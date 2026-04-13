import { Audit, Prisma } from 'generated/prisma/client';

/**
 * Represents the IAuditRepository contract.
 */
export interface IAuditRepository {
  findManyWithPagination(params: {
    skip: number;
    take: number;
    where?: Prisma.AuditWhereInput;
  }): Promise<{
    audits: Audit[];
    total: number;
  }>;
}
