import { INJECTION_TOKENS } from '@/modules/users/domain/constants/injection-token';
import { IUserRepository } from '@/modules/users/domain/interfaces/user-repository.interface';
import { UserMapper } from '@/modules/users/domain/mappers/user.mapper';
import { Inject } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { Prisma } from 'generated/prisma/client';
import { ListUserDto, ReadUserListDto } from '../../dtos/list-user.dto';
import { ListUsersQuery } from './list-user.query';

@QueryHandler(ListUsersQuery)
export class ListUserHandler implements IQueryHandler<ListUsersQuery> {
  private readonly userMapper = new UserMapper();

  constructor(
    @Inject(INJECTION_TOKENS.USER_REPOSITORY)
    private readonly userRepository: IUserRepository
  ) {}

  /**
   * Handles the list users query by retrieving a paginated list of users.
   * @param query List users query containing pagination and search parameters
   * @returns Paginated list of users
   */
  async execute(query: ListUsersQuery): Promise<ListUserDto> {
    const { dataPerPage, page, search } = query;

    const actualPage = Math.max(page, 1);
    const take = Math.max(dataPerPage, 1);
    const skip = (actualPage - 1) * take;

    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(search && {
        name: { contains: search, mode: 'insensitive' },
      }),
    };

    const { users, total } = await this.userRepository.findManyWithPagination({
      skip,
      take,
      where,
    });

    const totalPages = Math.max(Math.ceil(total / take), 1);

    const userDTOs: ReadUserListDto[] = users.map((user) =>
      this.userMapper.prismaToReadDTO(user)
    );

    return {
      data: userDTOs,
      actualPage,
      total,
      totalPages,
    };
  }
}
