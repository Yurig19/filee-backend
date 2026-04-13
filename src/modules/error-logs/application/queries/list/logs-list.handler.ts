import { INJECTION_TOKENS } from '@/modules/error-logs/domain/constants/injection-token';
import { ErrorLogMapper } from '@/modules/error-logs/domain/mappers/error-logs.mapper';
import { Inject } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Prisma } from 'generated/prisma/client';
import { ILogRepository } from '../../../domain/interfaces/log-repository.interface';
import { ListLogsDto } from '../../dtos/list-logs.dto';
import { LogsListQuery } from './logs-list.query';

@QueryHandler(LogsListQuery)
export class LogsListHandler implements IQueryHandler<LogsListQuery> {
  private readonly errorLogMapper = new ErrorLogMapper();

  constructor(
    @Inject(INJECTION_TOKENS.LOG_REPOSITORY)
    private readonly logsRepository: ILogRepository
  ) {}

  /**
   * Executes execute.
   * @param query Input parameter for execute.
   * @returns The result of execute.
   */
  async execute(query: LogsListQuery): Promise<ListLogsDto> {
    const { dataPerPage, page, search } = query;

    const actualPage = Math.max(page, 1);
    const take = Math.max(dataPerPage, 1);
    const skip = (actualPage - 1) * take;

    const where: Prisma.ErrorLogWhereInput = {};
    if (search && search.trim().length > 0) {
      where.OR = [
        {
          error: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          path: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          method: {
            contains: search,
            mode: 'insensitive',
          },
        },
      ];
    }

    const { logs, total } = await this.logsRepository.findManyWithPagination({
      skip,
      take,
      where,
    });

    const totalPages = Math.max(Math.ceil(total / take), 1);

    const logDTOs = this.errorLogMapper.prismaToDTOList(logs);

    return {
      data: logDTOs,
      actualPage,
      totalPages,
      total,
    };
  }
}
