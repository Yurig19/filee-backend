import { INJECTION_TOKENS } from '@/modules/audits/domain/constants/injection-token';
import { IAuditRepository } from '@/modules/audits/domain/interfaces/audit-repository.interface';
import { AuditReadMapper } from '@/modules/audits/domain/mappers/read-audit.mapper';
import { Inject } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Prisma } from 'generated/prisma/client';
import { ListAuditsDto } from '../../dtos/list-audits.dto';
import { ListAuditsQuery } from './list-audits-query';

@QueryHandler(ListAuditsQuery)
export class AuditsListHandler implements IQueryHandler<ListAuditsQuery> {
  constructor(
    @Inject(INJECTION_TOKENS.AUDIT_REPOSITORY)
    private readonly auditsRepository: IAuditRepository
  ) {}

  /**
   * Executes execute.
   * @param query Input parameter for execute.
   * @returns The result of execute.
   */
  async execute(query: ListAuditsQuery): Promise<ListAuditsDto> {
    const { dataPerPage, page, search } = query;
    const mapper = new AuditReadMapper();

    const actualPage = Math.max(page, 1);
    const take = Math.max(dataPerPage, 1);
    const skip = (actualPage - 1) * take;

    const where: Prisma.AuditWhereInput = {};

    if (search) {
      where.OR = [
        { entity: { contains: search, mode: 'insensitive' } },
        { method: { contains: search, mode: 'insensitive' } },
      ];
    }

    const { audits, total } =
      await this.auditsRepository.findManyWithPagination({
        skip,
        take,
        where,
      });

    const totalPages = Math.max(Math.ceil(total / take), 1);

    return {
      data: audits.map((audit) => mapper.toListDTO(audit)),
      actualPage,
      totalPages,
      total,
    };
  }
}
