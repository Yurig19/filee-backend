import { Role, User } from 'generated/prisma/client';
import { ReadUserDto } from '../../application/dtos/read-user.dto';
import { UserEntity } from '../entities/user.entity';
import { UserStatusEnum } from '../enums/user-status.enum';

/**
 * Defines the UserWithRole type.
 */
export type UserWithRole = User & {
  roles?: Pick<Role, 'name' | 'type'> | null;
};

export class UserMapper {
  /**
   * Executes toDomain.
   * @param prismaUser Input parameter for toDomain.
   * @returns The result of toDomain.
   */
  toDomain(prismaUser: User & { roles?: Role | null }): UserEntity {
    return UserEntity.reconstitute({
      uuid: prismaUser.uuid,
      name: prismaUser.name ?? '',
      email: prismaUser.email ?? '',
      hashedPassword: prismaUser.password ?? '',
      roleUuid: prismaUser.roleUuid ?? '',
      status: (prismaUser.status as UserStatusEnum) || UserStatusEnum.ACTIVE,
      createdAt: prismaUser.createdAt,
      updatedAt: prismaUser.updatedAt,
      deletedAt: prismaUser.deletedAt,
    });
  }

  /**
   * Executes toPersistence.
   * @param entity Input parameter for toPersistence.
   * @returns The result of toPersistence.
   */
  toPersistence(entity: UserEntity): {
    uuid: string;
    name: string;
    email: string;
    password: string;
    roleUuid: string;
    status: string;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
  } {
    return {
      uuid: entity.uuid,
      name: entity.name,
      email: entity.email,
      password: entity.passwordHash,
      roleUuid: entity.roleUuid,
      status: entity.status,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      deletedAt: entity.deletedAt,
    };
  }

  /**
   * Executes toReadDTO.
   * @param entity Input parameter for toReadDTO.
   * @param role Input parameter for toReadDTO.
   * @returns The result of toReadDTO.
   */
  toReadDTO(entity: UserEntity, role?: Role): ReadUserDto {
    return {
      uuid: entity.uuid,
      name: entity.name,
      email: entity.email,
      roleUuid: entity.roleUuid,
      role: (role ? role.type : null) as ReadUserDto['role'],
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      deletedAt: entity.deletedAt,
    } as ReadUserDto;
  }

  /**
   * Executes prismaToReadDTO.
   * @param prismaUser Input parameter for prismaToReadDTO.
   * @returns The result of prismaToReadDTO.
   */
  prismaToReadDTO(prismaUser: UserWithRole): ReadUserDto {
    return {
      uuid: prismaUser.uuid,
      name: prismaUser.name,
      email: prismaUser.email,
      roleUuid: prismaUser.roleUuid,
      role: (prismaUser.roles
        ? prismaUser.roles.type
        : null) as ReadUserDto['role'],
      createdAt: prismaUser.createdAt,
      updatedAt: prismaUser.updatedAt,
      deletedAt: prismaUser.deletedAt,
    } as ReadUserDto;
  }
}
