import { INJECTION_TOKENS } from '@/modules/roles/domain/constants/injection-token';
import { IRoleRepository } from '@/modules/roles/domain/interfaces/role-repository.interface';
import { UserMapper } from '@/modules/users/domain/mappers/user.mapper';
import { BadRequestException, Inject, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { INJECTION_TOKENS as INJECTION_TOKENS_USER } from '../../../domain/constants/injection-token';
import { IUserRepository } from '../../../domain/interfaces/user-repository.interface';
import { ReadUserDto } from '../../dtos/read-user.dto';
import { UpdateUserCommand } from './update-user.command';

@CommandHandler(UpdateUserCommand)
export class UpdateUserHandler implements ICommandHandler<UpdateUserCommand> {
  private readonly userMapper = new UserMapper();

  constructor(
    @Inject(INJECTION_TOKENS_USER.USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(INJECTION_TOKENS.ROLE_REPOSITORY)
    private readonly roleRepository: IRoleRepository
  ) {}

  /**
   * Handles the update user command by updating user information.
   * @param command Update user command containing user UUID and update data
   * @returns Updated user data
   */
  async execute(command: UpdateUserCommand): Promise<ReadUserDto> {
    const { uuid, updateUserDto } = command;

    const prismaUser = await this.userRepository.findByUuid(uuid);
    if (!prismaUser) {
      throw new NotFoundException('User not found');
    }

    const userEntity = this.userMapper.toDomain(prismaUser);

    if (updateUserDto.name) {
      userEntity.updateProfile(updateUserDto.name);
    }

    let newRoleUuid = prismaUser.roleUuid;
    if (updateUserDto.role) {
      const newRole = await this.roleRepository.findByType(updateUserDto.role);
      if (!newRole) {
        throw new BadRequestException('Role not found');
      }
      newRoleUuid = newRole.uuid;
    }

    const updatedUser = await this.userRepository.update(uuid, {
      name: userEntity.name,
      updatedAt: userEntity.updatedAt,
      ...(updateUserDto.role && {
        roleUuid: newRoleUuid,
      }),
    });

    if (!updatedUser) {
      throw new BadRequestException(
        'Failed to update user. User not found or update failed.'
      );
    }

    return this.userMapper.prismaToReadDTO(updatedUser);
  }
}
