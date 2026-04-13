import { RoleEnum } from '@/core/enums/role.enum';
import { prisma } from '@/core/lib/prisma';

/**
 * Executes createRole.
 * @param type Input parameter for createRole.
 * @returns The result of createRole.
 */
export const createRole = async (type: RoleEnum) => {
  return prisma.role.create({
    data: {
      name: type,
      type,
    },
  });
};
