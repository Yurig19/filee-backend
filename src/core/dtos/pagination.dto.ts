import { IQuery } from '@nestjs/cqrs';
import { ApiParamDecorator } from '../decorators/api-param.decorator';

/**
 * Generic base class for paginated list responses.
 * Concrete list DTOs should extend this class and declare their own `data` field.
 */
export class PaginatedResponseDto<T> {
  data: T[];

  @ApiParamDecorator({
    description: 'Total number of records available',
    required: false,
    type: Number,
    example: 42,
  })
  total: number;

  @ApiParamDecorator({
    description: 'Current page number',
    required: false,
    type: Number,
    example: 1,
  })
  actualPage: number;

  @ApiParamDecorator({
    description: 'Total number of pages',
    required: false,
    type: Number,
    example: 5,
  })
  totalPages: number;
}

/**
 * Base CQRS query for paginated list operations with optional search.
 */
export class PaginationQuery implements IQuery {
  constructor(
    public readonly page: number,
    public readonly dataPerPage: number,
    public readonly search?: string
  ) {}
}
