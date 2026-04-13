import { FileCreatedEventPayload } from '@/core/messaging/contracts/file-created.event';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { NOTIFICATIONS_INJECTION_TOKENS } from '../../domain/constants/injection-token';
import { INotificationRepository } from '../../domain/interfaces/notification-repository.interface';
import { NotificationMapper } from '../../domain/mappers/notification.mapper';
import { NotificationsGateway } from '../../infrastructure/realtime/notifications.gateway';

@Injectable()
export class HandleFileCreatedNotificationUseCase {
  private readonly logger = new Logger(
    HandleFileCreatedNotificationUseCase.name
  );
  private readonly notificationMapper = new NotificationMapper();

  constructor(
    @Inject(NOTIFICATIONS_INJECTION_TOKENS.NOTIFICATION_REPOSITORY)
    private readonly notificationRepository: INotificationRepository,
    private readonly notificationsGateway: NotificationsGateway
  ) {}

  async execute(payload: FileCreatedEventPayload): Promise<void> {
    if (
      payload.eventId &&
      (await this.notificationRepository.existsByEventId(payload.eventId))
    ) {
      this.logger.warn(
        `Skipping duplicate file.created event (eventId=${payload.eventId}).`
      );
      return;
    }

    if (payload.userUuid) {
      await this.notificationRepository.create({
        type: payload.eventType,
        title: 'Novo arquivo criado',
        message: `Arquivo ${payload.filename} foi criado.`,
        userUuid: payload.userUuid,
        payload: this.notificationMapper.toPrismaJsonValue(payload),
        eventId: payload.eventId,
      });
    }

    this.notificationsGateway.broadcastFileCreated(payload);
    this.logger.log(`Processed file.created for fileUuid=${payload.fileUuid}.`);
  }
}
