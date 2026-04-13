import { prisma } from '@/core/lib/prisma';
import { Injectable } from '@nestjs/common';
import { ErrorLog, Prisma } from 'generated/prisma/client';
import { ILogRepository } from '../../domain/interfaces/log-repository.interface';

@Injectable()
export class LogRepository implements ILogRepository {
  /**
   * Executes findManyWithPagination.
   * @param params Input parameter for findManyWithPagination.
   * @returns The result of findManyWithPagination.
   */
  async findManyWithPagination(params: {
    skip: number;
    take: number;
    where?: Prisma.ErrorLogWhereInput;
  }): Promise<{ logs: ErrorLog[]; total: number }> {
    const { skip, take, where } = params;

    const [logs, total] = await prisma.$transaction([
      prisma.errorLog.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.errorLog.count({ where }),
    ]);

    return { logs, total };
  }
}
