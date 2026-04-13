import { AppConfigModule } from '@/core/config/env';
import { EnvSchema } from '@/core/config/env/env.schema';
import { HealthModule } from '@/core/health/health.module';
import { EventContractsModule } from '@/core/messaging/contracts/event-contracts.module';
import { RabbitmqSetupService } from '@/core/messaging/rabbitmq-setup.service';
import { HttpObservabilityInterceptor } from '@/core/observability/http-observability.interceptor';
import { ObservabilityModule } from '@/core/observability/observability.module';
import { RequestContextMiddleware } from '@/core/observability/request-context.middleware';
import { EmailTemplateModule } from '@/modules/email-template/email-template.module';
import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtModule } from '@nestjs/jwt';
import { ListNotificationsHandler } from './application/queries/list/list-notifications.handler';
import { HandleFileCreatedNotificationUseCase } from './application/use-cases/handle-file-created-notification.use-case';
import { HandleUserCreatedNotificationUseCase } from './application/use-cases/handle-user-created-notification.use-case';
import { NOTIFICATIONS_INJECTION_TOKENS } from './domain/constants/injection-token';
import { NotificationsJwtGuard } from './infrastructure/http/guards/notifications-jwt.guard';
import { NotificationsController } from './infrastructure/http/notifications.controller';
import { FileCreatedConsumer } from './infrastructure/messaging/file-created.consumer';
import { UserCreatedConsumer } from './infrastructure/messaging/user-created.consumer';
import { NotificationsGateway } from './infrastructure/realtime/notifications.gateway';
import { NotificationRepository } from './infrastructure/repositories/notification.repository';

@Module({
  imports: [
    AppConfigModule,
    ObservabilityModule,
    EventContractsModule,
    HealthModule,
    CqrsModule,
    EmailTemplateModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService<EnvSchema>) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
      }),
      inject: [ConfigService],
    }),
  ],
  providers: [
    RabbitmqSetupService,
    {
      provide: NOTIFICATIONS_INJECTION_TOKENS.NOTIFICATION_REPOSITORY,
      useClass: NotificationRepository,
    },
    HandleUserCreatedNotificationUseCase,
    HandleFileCreatedNotificationUseCase,
    ListNotificationsHandler,
    NotificationsJwtGuard,
    NotificationsGateway,
    {
      provide: APP_INTERCEPTOR,
      useClass: HttpObservabilityInterceptor,
    },
  ],
  controllers: [
    UserCreatedConsumer,
    FileCreatedConsumer,
    NotificationsController,
  ],
})
export class NotificationsModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestContextMiddleware).forRoutes('*');
  }
}
