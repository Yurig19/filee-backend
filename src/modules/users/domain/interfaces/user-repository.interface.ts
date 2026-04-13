import { Prisma, Role, User } from 'generated/prisma/client';

/**
 * Defines the UserWithRole type.
 */
export type UserWithRole = User & { roles: Role };

/**
 * Represents the IUserRepository contract.
 */
export interface IUserRepository {
  create(data: {
    name: string;
    email: string;
    password: string;
    roleUuid: string;
  }): Promise<UserWithRole>;

  findByUuid(uuid: string): Promise<UserWithRole | null>;

  findByEmail(email: string): Promise<UserWithRole | null>;

  findByEmailForAuth(email: string): Promise<UserWithRole | null>;

  countByEmail(email: string): Promise<number>;

  countByUuid(uuid: string): Promise<number>;

  findManyWithPagination(params: {
    skip: number;
    take: number;
    where?: Prisma.UserWhereInput;
  }): Promise<{
    users: (User & { roles: Pick<Role, 'name' | 'type'> })[];
    total: number;
  }>;

  update(uuid: string, data: Prisma.UserUpdateInput): Promise<UserWithRole>;

  delete(uuid: string): Promise<void>;

  softDelete(uuid: string): Promise<void>;
}
