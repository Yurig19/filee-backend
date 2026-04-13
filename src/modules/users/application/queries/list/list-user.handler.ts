import {
  calcTotalPages,
  parsePaginationParams,
} from '@/core/pagination/pagination.helper';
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
    const { actualPage, take, skip } = parsePaginationParams(page, dataPerPage);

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

    const userDTOs: ReadUserListDto[] = users.map((user) =>
      this.userMapper.prismaToReadDTO(user)
    );

    return {
      data: userDTOs,
      actualPage,
      total,
      totalPages: calcTotalPages(total, take),
    };
  }
}
