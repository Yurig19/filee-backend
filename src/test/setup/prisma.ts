import { prisma } from '@/core/lib/prisma';
import { setupTestEnv } from './test-env';

setupTestEnv();

/**
 * Truncates the public schema test tables while preserving migrations.
 * @returns The result of resetDatabase.
 */
export const resetDatabase = async (): Promise<void> => {
  const tables = await prisma.$queryRaw<Array<{ tablename: string }>>`
    SELECT tablename::text AS tablename
    FROM pg_tables
    WHERE schemaname = 'public'
  `;

  for (const { tablename } of tables) {
    if (tablename === '_prisma_migrations') {
      continue;
    }

    await prisma.$executeRawUnsafe(
      `TRUNCATE TABLE "public"."${tablename}" RESTART IDENTITY CASCADE;`
    );
  }
};

/**
 * Closes the shared Prisma client used by tests.
 * @returns The result of disconnectPrisma.
 */
export const disconnectPrisma = async (): Promise<void> => {
  await prisma.$disconnect();
};
