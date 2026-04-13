import { prisma } from '@/core/lib/prisma';
import { Injectable } from '@nestjs/common';
import { Notification, Prisma } from 'generated/prisma/client';
import {
  CreateNotificationInput,
  INotificationRepository,
} from '../../domain/interfaces/notification-repository.interface';

@Injectable()
export class NotificationRepository implements INotificationRepository {
  async create(data: CreateNotificationInput): Promise<Notification> {
    return prisma.notification.create({
      data: {
        type: data.type,
        title: data.title,
        message: data.message,
        userUuid: data.userUuid ?? null,
        payload: data.payload,
        eventId: data.eventId ?? null,
      },
    });
  }

  async existsByEventId(eventId: string): Promise<boolean> {
    const count = await prisma.notification.count({ where: { eventId } });
    return count > 0;
  }

  async findManyByUserUuidWithPagination(params: {
    userUuid: string;
    skip: number;
    take: number;
    where?: Prisma.NotificationWhereInput;
  }): Promise<{ notifications: Notification[]; total: number }> {
    const { userUuid, skip, take, where } = params;

    const whereInput: Prisma.NotificationWhereInput = {
      ...where,
      userUuid,
    };

    const [notifications, total] = await prisma.$transaction([
      prisma.notification.findMany({
        where: whereInput,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({ where: whereInput }),
    ]);

    return {
      notifications,
      total,
    };
  }
}
