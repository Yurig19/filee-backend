import { Notification, Prisma } from 'generated/prisma/client';

export interface CreateNotificationInput {
  type: string;
  title: string;
  message: string;
  userUuid?: string | null;
  payload?: Prisma.InputJsonValue;
  eventId?: string;
}

export interface INotificationRepository {
  create(data: CreateNotificationInput): Promise<Notification>;
  existsByEventId(eventId: string): Promise<boolean>;

  findManyByUserUuidWithPagination(params: {
    userUuid: string;
    skip: number;
    take: number;
    where?: Prisma.NotificationWhereInput;
  }): Promise<{
    notifications: Notification[];
    total: number;
  }>;
}
