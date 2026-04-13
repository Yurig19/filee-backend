import { ErrorLog, Prisma } from 'generated/prisma/client';

/**
 * Represents the ILogRepository contract.
 */
export interface ILogRepository {
  findManyWithPagination(params: {
    skip: number;
    take: number;
    where?: Prisma.ErrorLogWhereInput;
  }): Promise<{
    logs: ErrorLog[];
    total: number;
  }>;
}
