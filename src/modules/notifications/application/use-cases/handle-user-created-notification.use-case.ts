import { UserCreatedEventPayload } from '@/core/messaging/contracts/user-created.event';
import { SendEmailService } from '@/modules/email-template/application/services/send-email.service';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { NOTIFICATIONS_INJECTION_TOKENS } from '../../domain/constants/injection-token';
import { INotificationRepository } from '../../domain/interfaces/notification-repository.interface';
import { NotificationMapper } from '../../domain/mappers/notification.mapper';
import { NotificationsGateway } from '../../infrastructure/realtime/notifications.gateway';

@Injectable()
export class HandleUserCreatedNotificationUseCase {
  private readonly logger = new Logger(
    HandleUserCreatedNotificationUseCase.name
  );
  private readonly notificationMapper = new NotificationMapper();

  constructor(
    private readonly sendEmailService: SendEmailService,
    @Inject(NOTIFICATIONS_INJECTION_TOKENS.NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: INotificationRepository,
    private readonly notificationsGateway: NotificationsGateway
  ) {}

  async execute(payload: UserCreatedEventPayload): Promise<void> {
    if (!payload || !payload.email) {
      this.logger.warn('Received user.created without email.');
      return;
    }

    if (
      payload.eventId &&
      (await this.notificationRepository.existsByEventId(payload.eventId))
    ) {
      this.logger.warn(
        `Skipping duplicate user.created event (eventId=${payload.eventId}).`
      );
      return;
    }

    await this.sendEmailService.sendTemplateEmail(
      payload.email,
      'welcome-user',
      {
        name: payload.name,
        email: payload.email,
      }
    );

    await this.notificationRepository.create({
      type: payload.eventType,
      title: 'Conta criada com sucesso',
      message: `Bem-vindo, ${payload.name}. Sua conta foi criada.`,
      userUuid: payload.userUuid,
      payload: this.notificationMapper.toPrismaJsonValue(payload),
      eventId: payload.eventId,
    });

    this.notificationsGateway.broadcastUserCreated(payload);
    this.logger.log(`Processed user.created for ${payload.email}.`);
  }
}
