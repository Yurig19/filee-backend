import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from '@nestjs/core';
import { CqrsModule } from '@nestjs/cqrs';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ThrottlerStorageRedisService } from 'nestjs-throttler-storage-redis';
import { AppConfigModule } from './core/config/env';
import { EnvSchema } from './core/config/env/env.schema';
import { BaseExceptionFilter } from './core/filters/exception.filter';
import { HealthModule } from './core/health/health.module';
import { AuditInterceptor } from './core/interceptors/audits.interceptor';
import { EventContractsModule } from './core/messaging/contracts/event-contracts.module';
import { CsrfMiddleware } from './core/middleware/csrf.middleware';
import { HttpObservabilityInterceptor } from './core/observability/http-observability.interceptor';
import { ObservabilityModule } from './core/observability/observability.module';
import { RequestContextMiddleware } from './core/observability/request-context.middleware';
import { AuditsModule } from './modules/audits/audits.module';
import { AuthModule } from './modules/auth/auth.module';
import { EmailTemplateModule } from './modules/email-template/email-template.module';
import { LogsModule } from './modules/error-logs/logs.module';
import { FileModule } from './modules/files/files.module';
import { InitModule } from './modules/init/init.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { UserModule } from './modules/users/users.module';

@Module({
  imports: [
    AppConfigModule,
    ObservabilityModule,
    EventContractsModule,
    HealthModule,
    CqrsModule,

    ThrottlerModule.forRootAsync({
      imports: [AppConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<EnvSchema>) => {
        const redisUrl = configService.get<string>('REDIS_URL');
        return {
          storage: redisUrl
            ? new ThrottlerStorageRedisService(redisUrl)
            : undefined,
          throttlers: [
            { name: 'short', ttl: 1000, limit: 3 },
            { name: 'medium', ttl: 10000, limit: 20 },
            { name: 'long', ttl: 60000, limit: 100 },
          ],
        };
      },
    }),

    InitModule,

    //
    UserModule,
    AuthModule,

    //
    FileModule,
    EmailTemplateModule,
    NotificationsModule,

    //
    AuditsModule,
    LogsModule,
  ],
  controllers: [],
  providers: [
    {
      provide: APP_FILTER,
      useClass: BaseExceptionFilter,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: AuditInterceptor,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: HttpObservabilityInterceptor,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
  exports: [CqrsModule],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
    consumer.apply(CsrfMiddleware).forRoutes('*');
  }
}
