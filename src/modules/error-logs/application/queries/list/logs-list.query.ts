import { IQuery } from '@nestjs/cqrs';

import { PaginationQuery } from '@/core/dtos/pagination.dto';

export class LogsListQuery extends PaginationQuery implements IQuery {}
