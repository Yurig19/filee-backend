import { IQuery } from '@nestjs/cqrs';

import { PaginationQuery } from '@/core/dtos/pagination.dto';

export class ListUsersQuery extends PaginationQuery implements IQuery {}
