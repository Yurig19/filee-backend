import { DeleteDto } from '@/core/dtos/delete.dto';
import { HttpStatusCodeEnum } from '@/core/enums/errors/statusCodeErrors.enum';
import { UserMapper } from '@/modules/users/domain/mappers/user.mapper';
import { Inject, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { INJECTION_TOKENS } from '../../../domain/constants/injection-token';
import { IUserRepository } from '../../../domain/interfaces/user-repository.interface';
import { DeleteUserCommand } from './delete-user.command';

@CommandHandler(DeleteUserCommand)
export class DeleteUserHandler implements ICommandHandler<DeleteUserCommand> {
  private readonly userMapper = new UserMapper();

  constructor(
    @Inject(INJECTION_TOKENS.USER_REPOSITORY)
    private readonly userRepository: IUserRepository
  ) {}

  /**
   * Handles the delete user command by soft deleting a user.
   * @param command Delete user command containing user UUID
   * @returns Deletion confirmation message
   */
  async execute(command: DeleteUserCommand): Promise<DeleteDto> {
    const { uuid } = command;

    const prismaUser = await this.userRepository.findByUuid(uuid);
    if (!prismaUser) {
      throw new NotFoundException('User not found');
    }

    const userEntity = this.userMapper.toDomain(prismaUser);

    userEntity.softDelete();

    await this.userRepository.softDelete(uuid);

    return {
      statusCode: HttpStatusCodeEnum.OK,
      success: true,
      message: 'User successfully deleted',
    };
  }
}
