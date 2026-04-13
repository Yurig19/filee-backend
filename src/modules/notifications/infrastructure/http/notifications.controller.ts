import { ApiController } from '@/core/decorators/api-controller.decorator';
import { ApiEndpoint } from '@/core/decorators/methods.decorator';
import {
  ParseBoolPipe,
  ParseIntPipe,
  Query,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Request } from 'express';
import { ListNotificationsDto } from '../../application/dtos/list-notifications.dto';
import { ListNotificationsQuery } from '../../application/queries/list/list-notifications.query';
import { NotificationsJwtGuard } from './guards/notifications-jwt.guard';

interface NotificationsRequest extends Request {
  user?: {
    userUuid: string;
  };
}

@ApiController('notifications')
@UseGuards(NotificationsJwtGuard)
export class NotificationsController {
  constructor(private readonly queryBus: QueryBus) {}

  @ApiEndpoint({
    method: 'GET',
    path: '/list',
    responseType: ListNotificationsDto,
    summary: 'List notifications',
    description:
      'Lists persisted notifications for the authenticated user with pagination and optional filters.',
    operationId: 'listNotifications',
    successDescription: 'Notifications listed successfully',
    isAuth: false,
    queries: [
      { name: 'page', type: Number, required: true },
      { name: 'dataPerPage', type: Number, required: true },
      { name: 'type', type: String, required: false },
      { name: 'isRead', type: Boolean, required: false },
    ],
  })
  async list(
    @Req() req: NotificationsRequest,
    @Query('page', ParseIntPipe) page: number,
    @Query('dataPerPage', ParseIntPipe) dataPerPage: number,
    @Query('type') type?: string,
    @Query('isRead', new ParseBoolPipe({ optional: true })) isRead?: boolean
  ): Promise<ListNotificationsDto> {
    const requestUser = req.user;
    if (!requestUser || !requestUser.userUuid) {
      throw new UnauthorizedException('Missing authenticated user context.');
    }

    return this.queryBus.execute(
      new ListNotificationsQuery(
        requestUser.userUuid,
        page,
        dataPerPage,
        type,
        isRead
      )
    );
  }
}
