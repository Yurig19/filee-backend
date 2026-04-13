import { prisma } from '@/core/lib/prisma';
import { Injectable } from '@nestjs/common';
import { Role } from 'generated/prisma/client';
import { IRoleRepository } from '../../domain/interfaces/role-repository.interface';

@Injectable()
export class RoleRepository implements IRoleRepository {
  /**
   * Executes findByType.
   * @param type Input parameter for findByType.
   * @returns The result of findByType.
   */
  async findByType(type: string): Promise<{ uuid: string } | null> {
    return prisma.role.findUnique({
      where: { type },
      select: { uuid: true },
    });
  }

  /**
   * Executes create.
   * @param data Input parameter for create.
   * @returns The result of create.
   */
  async create(data: { name: string; type: string }): Promise<Role> {
    return prisma.role.create({
      data,
    });
  }
}
