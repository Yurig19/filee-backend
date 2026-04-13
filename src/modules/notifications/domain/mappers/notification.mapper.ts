import { Notification, Prisma } from 'generated/prisma/client';
import { ReadNotificationDto } from '../../application/dtos/read-notification.dto';

export class NotificationMapper {
  toReadDto(entity: Notification): ReadNotificationDto {
    return {
      uuid: entity.uuid,
      type: entity.type,
      title: entity.title,
      message: entity.message,
      payload: entity.payload as Record<string, unknown> | null,
      isRead: entity.isRead,
      readAt: entity.readAt,
      userUuid: entity.userUuid,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  toReadDtoList(entities: Notification[]): ReadNotificationDto[] {
    return entities.map((item) => this.toReadDto(item));
  }

  toPrismaJsonValue(
    payload: Record<string, unknown> | null
  ): Prisma.InputJsonValue | undefined {
    if (!payload) return undefined;
    return payload as Prisma.InputJsonValue;
  }
}
