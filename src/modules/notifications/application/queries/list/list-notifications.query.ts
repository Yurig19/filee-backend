import { IQuery } from '@nestjs/cqrs';

import { PaginationQuery } from '@/core/dtos/pagination.dto';

export class ListNotificationsQuery extends PaginationQuery implements IQuery {
  constructor(
    public readonly userUuid: string,
    page: number,
    dataPerPage: number,
    public readonly type?: string,
    public readonly isRead?: boolean
  ) {
    super(page, dataPerPage);
  }
}
