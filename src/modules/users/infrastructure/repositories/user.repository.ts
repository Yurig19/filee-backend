import { prisma } from '@/core/lib/prisma';
import { Injectable } from '@nestjs/common';
import { Prisma, User } from 'generated/prisma/client';
import { UserStatusEnum } from '../../domain/enums/user-status.enum';
import {
  IUserRepository,
  UserWithRole,
} from '../../domain/interfaces/user-repository.interface';

@Injectable()
export class UserRepository implements IUserRepository {
  private readonly activeUserWhere = {
    deletedAt: null,
    status: UserStatusEnum.ACTIVE,
  } satisfies Prisma.UserWhereInput;

  /**
   * Executes create.
   * @param data Input parameter for create.
   * @returns The result of create.
   */
  async create(data: {
    name: string;
    email: string;
    password: string;
    roleUuid: string;
  }): Promise<UserWithRole> {
    return prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        password: data.password,
        roles: { connect: { uuid: data.roleUuid } },
      },
      include: { roles: true },
    });
  }

  /**
   * Executes findByUuid.
   * @param uuid Input parameter for findByUuid.
   * @returns The result of findByUuid.
   */
  async findByUuid(uuid: string): Promise<UserWithRole | null> {
    return prisma.user.findFirst({
      where: {
        uuid,
        ...this.activeUserWhere,
      },
      include: { roles: true },
    });
  }

  /**
   * Executes findByEmail.
   * @param email Input parameter for findByEmail.
   * @returns The result of findByEmail.
   */
  async findByEmail(email: string): Promise<UserWithRole | null> {
    return prisma.user.findFirst({
      where: {
        email,
        ...this.activeUserWhere,
      },
      include: { roles: true },
    });
  }

  /**
   * Executes findByEmailForAuth.
   * @param email Input parameter for findByEmailForAuth.
   * @returns The result of findByEmailForAuth.
   */
  async findByEmailForAuth(email: string): Promise<UserWithRole | null> {
    return prisma.user.findFirst({
      where: {
        email,
        ...this.activeUserWhere,
      },
      include: { roles: true },
    });
  }

  /**
   * Executes countByEmail.
   * @param email Input parameter for countByEmail.
   * @returns The result of countByEmail.
   */
  async countByEmail(email: string): Promise<number> {
    return prisma.user.count({
      where: { deletedAt: null, email },
    });
  }

  /**
   * Executes countByUuid.
   * @param uuid Input parameter for countByUuid.
   * @returns The result of countByUuid.
   */
  async countByUuid(uuid: string): Promise<number> {
    return prisma.user.count({
      where: { deletedAt: null, uuid },
    });
  }

  /**
   * Executes findManyWithPagination.
   * @param params Input parameter for findManyWithPagination.
   * @returns The result of findManyWithPagination.
   */
  async findManyWithPagination(params: {
    skip: number;
    take: number;
    where?: Prisma.UserWhereInput;
  }): Promise<{
    users: (User & {
      roles: { name: string | null; type: string | null } | null;
    })[];
    total: number;
  }> {
    const { skip, take, where } = params;

    const [users, total] = await prisma.$transaction([
      prisma.user.findMany({
        where,
        skip,
        take,
        include: { roles: { select: { name: true, type: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    return { users, total };
  }

  /**
   * Executes update.
   * @param uuid Input parameter for update.
   * @param data Input parameter for update.
   * @returns The result of update.
   */
  async update(
    uuid: string,
    data: Prisma.UserUpdateInput
  ): Promise<UserWithRole> {
    return prisma.user.update({
      where: { uuid },
      data,
      include: { roles: true },
    });
  }

  /**
   * Executes delete.
   * @param uuid Input parameter for delete.
   * @returns The result of delete.
   */
  async delete(uuid: string): Promise<void> {
    await prisma.user.delete({ where: { uuid } });
  }

  /**
   * Executes softDelete.
   * @param uuid Input parameter for softDelete.
   * @returns The result of softDelete.
   */
  async softDelete(uuid: string): Promise<void> {
    await prisma.user.update({
      where: { uuid },
      data: { deletedAt: new Date() },
    });
  }

  async findByUuidForGuard(uuid: string): Promise<UserWithRole | null> {
    return prisma.user.findFirst({
      where: { uuid, deletedAt: null },
      include: { roles: true },
    });
  }

  async incrementLoginAttempts(uuid: string): Promise<void> {
    const MAX_ATTEMPTS = 5;
    const LOCKOUT_MINUTES = 15;

    const user = await prisma.user.findUnique({ where: { uuid } });
    if (!user) return;

    const attempts = user.loginAttempts + 1;
    const lockedUntil =
      attempts >= MAX_ATTEMPTS
        ? new Date(Date.now() + LOCKOUT_MINUTES * 60 * 1000)
        : null;

    await prisma.user.update({
      where: { uuid },
      data: { loginAttempts: attempts, lockedUntil },
    });
  }

  async resetLoginAttempts(uuid: string): Promise<void> {
    await prisma.user.update({
      where: { uuid },
      data: { loginAttempts: 0, lockedUntil: null },
    });
  }
}
