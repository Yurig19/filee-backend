import { EnvSchema } from '@/core/config/env/env.schema';
import {
  Controller,
  ForbiddenException,
  Get,
  Header,
  Req,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { MetricsService } from './metrics.service';

@ApiTags('Metrics')
@Controller('metrics')
export class MetricsController {
  private readonly allowedIps: Set<string>;

  constructor(
    private readonly metricsService: MetricsService,
    private readonly configService: ConfigService<EnvSchema>
  ) {
    const raw = this.configService.get<string>('METRICS_ALLOWED_IPS') ?? '';
    this.allowedIps = new Set(
      raw
        .split(',')
        .map((ip: string) => ip.trim())
        .filter(Boolean)
    );
  }

  @Get()
  @Header('Content-Type', 'text/plain; version=0.0.4; charset=utf-8')
  @ApiOperation({
    summary: 'Prometheus metrics',
    description:
      'Returns application metrics in Prometheus text format. In production, restricted to IPs listed in METRICS_ALLOWED_IPS.',
    operationId: 'getMetrics',
  })
  @ApiProduces('text/plain')
  @ApiOkResponse({
    description: 'Metrics in Prometheus exposition format',
    content: {
      'text/plain': {
        example:
          'http_requests_total{method="GET",route="/api/v1/health/ready",status="200"} 42',
      },
    },
  })
  async getMetrics(@Req() req: Request): Promise<string> {
    const isProduction =
      this.configService.get<string>('NODE_ENV') === 'production';

    if (isProduction && this.allowedIps.size > 0) {
      const clientIp = (req.ip ?? '').replace('::ffff:', '');
      if (!this.allowedIps.has(clientIp)) {
        throw new ForbiddenException('Metrics endpoint access denied.');
      }
    }

    return this.metricsService.toPrometheus();
  }
}
