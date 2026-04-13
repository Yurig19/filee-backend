import { AppConfigModule } from '@/core/config/env';
import { EnvSchema } from '@/core/config/env/env.schema';
import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoggerModule } from 'nestjs-pino';
import { MetricsController } from './metrics.controller';
import { MetricsService } from './metrics.service';
import { RequestContextService } from './request-context.service';

@Global()
@Module({
  imports: [
    LoggerModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<EnvSchema>) => {
        const isDev = configService.get<string>('NODE_ENV') !== 'production';

        return {
          pinoHttp: {
            level: isDev ? 'debug' : 'info',
            transport: isDev
              ? {
                  target: 'pino-pretty',
                  options: { colorize: true, singleLine: true },
                }
              : undefined,
            quietReqLogger: true,
            customProps: () => ({ context: 'HTTP' }),
            serializers: {
              req(req) {
                return {
                  method: req.method,
                  url: req.url,
                  query: req.query,
                };
              },
              res(res) {
                return { statusCode: res.statusCode };
              },
            },
            redact: {
              paths: ['req.headers.authorization', 'req.headers.cookie'],
              censor: '[REDACTED]',
            },
          },
        };
      },
    }),
  ],
  controllers: [MetricsController],
  providers: [MetricsService, RequestContextService],
  exports: [MetricsService, RequestContextService],
})
export class ObservabilityModule {}
