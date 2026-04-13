import {
  calcTotalPages,
  parsePaginationParams,
} from '@/core/pagination/pagination.helper';
import { Inject } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Prisma } from 'generated/prisma/client';
import { NOTIFICATIONS_INJECTION_TOKENS } from '../../../domain/constants/injection-token';
import { INotificationRepository } from '../../../domain/interfaces/notification-repository.interface';
import { NotificationMapper } from '../../../domain/mappers/notification.mapper';
import { ListNotificationsDto } from '../../dtos/list-notifications.dto';
import { ListNotificationsQuery } from './list-notifications.query';

@QueryHandler(ListNotificationsQuery)
export class ListNotificationsHandler
  implements IQueryHandler<ListNotificationsQuery>
{
  private readonly mapper = new NotificationMapper();

  constructor(
    @Inject(NOTIFICATIONS_INJECTION_TOKENS.NOTIFICATION_REPOSITORY)
    private readonly notificationsRepository: INotificationRepository
  ) {}

  async execute(query: ListNotificationsQuery): Promise<ListNotificationsDto> {
    const { actualPage, take, skip } = parsePaginationParams(
      query.page,
      query.dataPerPage
    );

    const where: Prisma.NotificationWhereInput = {};

    const normalizedType = query.type ? query.type.trim() : '';
    if (normalizedType) {
      where.type = normalizedType;
    }

    if (typeof query.isRead === 'boolean') {
      where.isRead = query.isRead;
    }

    const { notifications, total } =
      await this.notificationsRepository.findManyByUserUuidWithPagination({
        userUuid: query.userUuid,
        skip,
        take,
        where,
      });

    return {
      data: this.mapper.toReadDtoList(notifications),
      total,
      actualPage,
      totalPages: calcTotalPages(total, take),
    };
  }
}
