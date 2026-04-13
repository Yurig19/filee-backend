import { prisma } from '@/core/lib/prisma';
import { Injectable } from '@nestjs/common';
import { Audit, Prisma } from 'generated/prisma/client';
import { IAuditRepository } from '../../domain/interfaces/audit-repository.interface';

@Injectable()
export class AuditRepository implements IAuditRepository {
  /**
   * Executes findManyWithPagination.
   * @param params Input parameter for findManyWithPagination.
   * @returns The result of findManyWithPagination.
   */
  async findManyWithPagination(params: {
    skip: number;
    take: number;
    where?: Prisma.AuditWhereInput;
  }): Promise<{ audits: Audit[]; total: number }> {
    const { skip, take, where } = params;

    const [audits, total] = await prisma.$transaction([
      prisma.audit.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.audit.count({ where }),
    ]);

    return { audits, total };
  }
}
