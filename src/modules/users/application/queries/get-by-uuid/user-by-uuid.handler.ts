import { UserMapper } from '@/modules/users/domain/mappers/user.mapper';
import { Inject, NotFoundException } from '@nestjs/common';
import { type IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { INJECTION_TOKENS } from '../../../domain/constants/injection-token';
import { IUserRepository } from '../../../domain/interfaces/user-repository.interface';
import { ReadUserDto } from '../../dtos/read-user.dto';
import { UserByUuidQuery } from './user-by-uuid.query';

@QueryHandler(UserByUuidQuery)
export class UserByUuidHandler implements IQueryHandler<UserByUuidQuery> {
  private readonly userMapper = new UserMapper();

  constructor(
    @Inject(INJECTION_TOKENS.USER_REPOSITORY)
    private readonly userRepository: IUserRepository
  ) {}

  /**
   * Handles the user by UUID query by retrieving a user by their UUID.
   * @param query User by UUID query containing user UUID
   * @returns User data if found
   */
  async execute(query: UserByUuidQuery): Promise<ReadUserDto> {
    const { uuid } = query;

    const userdata = await this.userRepository.findByUuid(uuid);

    if (!userdata) {
      throw new NotFoundException('User not found.');
    }

    return this.userMapper.prismaToReadDTO(userdata);
  }
}
