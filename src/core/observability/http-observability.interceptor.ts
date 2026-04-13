import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';
import { MetricsService } from './metrics.service';
import { RequestContextService } from './request-context.service';

@Injectable()
export class HttpObservabilityInterceptor implements NestInterceptor {
  private readonly logger = new Logger(HttpObservabilityInterceptor.name);

  constructor(
    private readonly metricsService: MetricsService,
    private readonly requestContextService: RequestContextService
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();
    const start = Date.now();

    return next.handle().pipe(
      finalize(() => {
        const durationMs = Date.now() - start;
        const method = String(request.method ?? 'UNKNOWN');
        const route = String(request.route?.path ?? request.path ?? 'unknown');
        const status = Number(response.statusCode ?? 500);
        const requestId = this.requestContextService.getRequestId();

        this.metricsService.incrementHttpRequests(method, route, status);
        this.metricsService.observeHttpDuration(method, route, durationMs);

        this.logger.log(
          JSON.stringify({
            requestId,
            method,
            route,
            status,
            durationMs,
          })
        );
      })
    );
  }
}
