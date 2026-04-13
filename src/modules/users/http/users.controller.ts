import { ApiController } from '@/core/decorators/api-controller.decorator';
import { ApiEndpoint } from '@/core/decorators/methods.decorator';
import { DeleteDto } from '@/core/dtos/delete.dto';
import { RoleEnum } from '@/core/enums/role.enum';
import { Body, ParseIntPipe, ParseUUIDPipe, Query } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { CreateUserCommand } from '../application/commands/create/create-user.command';
import { DeleteUserCommand } from '../application/commands/delete/delete-user.command';
import { UpdateUserCommand } from '../application/commands/update/update-user.command';
import { CreateUserDto } from '../application/dtos/create-user.dto';
import { ListUserDto } from '../application/dtos/list-user.dto';
import { ReadUserDto } from '../application/dtos/read-user.dto';
import { UpdateUserDto } from '../application/dtos/update-user.dto';
import { UserByUuidQuery } from '../application/queries/get-by-uuid/user-by-uuid.query';
import { ListUsersQuery } from '../application/queries/list/list-user.query';

@ApiController('users')
export class UsersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  /**
   * Executes create.
   * @param createUserDto Input parameter for create.
   * @returns The result of create.
   */
  @ApiEndpoint({
    method: 'POST',
    bodyType: CreateUserDto,
    responseType: ReadUserDto,
    path: '/create',
    summary: 'Create a new user',
    description:
      'Accepts user data and creates a new user record in the system.',
    operationId: 'createUser',
    successDescription: 'User successfully created',
    isAuth: true,
    roles: [RoleEnum.admin],
  })
  async create(@Body() createUserDto: CreateUserDto): Promise<ReadUserDto> {
    return this.commandBus.execute(new CreateUserCommand(createUserDto));
  }

  /**
   * Executes getByUuid.
   * @param uuid Input parameter for getByUuid.
   * @returns The result of getByUuid.
   */
  @ApiEndpoint({
    method: 'GET',
    responseType: ReadUserDto,
    path: '/find-by-uuid',
    summary: 'Find a user by UUID',
    description: 'Retrieves a user based on the provided UUID parameter.',
    operationId: 'getByUserUuid',
    successDescription: 'User successfully found',
    isAuth: true,
    roles: [RoleEnum.admin],
    queries: [
      { name: 'uuid', type: String, required: true, description: 'User UUID' },
    ],
  })
  async getByUuid(
    @Query('uuid', ParseUUIDPipe) uuid: string
  ): Promise<ReadUserDto> {
    return this.queryBus.execute<UserByUuidQuery, ReadUserDto>(
      new UserByUuidQuery(uuid)
    );
  }

  /**
   * Executes list.
   * @param page Input parameter for list.
   * @param dataPerPage Input parameter for list.
   * @param search Input parameter for list.
   * @returns The result of list.
   */
  @ApiEndpoint({
    method: 'GET',
    path: '/list',
    summary: 'List users with pagination and search',
    description:
      'Returns a paginated list of users. Supports optional search by name.',
    operationId: 'listUsers',
    responseType: ListUserDto,
    isAuth: true,
    successDescription: 'Users successfully listed',
    roles: [RoleEnum.admin],
    queries: [
      {
        name: 'page',
        type: Number,
        required: true,
        description: 'Page number',
      },
      {
        name: 'dataPerPage',
        type: Number,
        required: true,
        description: 'Items per page',
      },
      {
        name: 'search',
        type: String,
        required: false,
        description: 'Optional search term',
      },
    ],
  })
  async list(
    @Query('page', ParseIntPipe) page: number,
    @Query('dataPerPage', ParseIntPipe) dataPerPage: number,
    @Query('search') search?: string
  ): Promise<ListUserDto> {
    return this.queryBus.execute<ListUsersQuery, ListUserDto>(
      new ListUsersQuery(page, dataPerPage, search)
    );
  }

  /**
   * Executes update.
   * @param uuid Input parameter for update.
   * @param updateUserDto Input parameter for update.
   * @returns The result of update.
   */
  @ApiEndpoint({
    method: 'PUT',
    path: '/update',
    summary: 'Update a user by UUID',
    description: 'Updates the user information for the specified UUID.',
    operationId: 'updateUser',
    bodyType: UpdateUserDto,
    responseType: ReadUserDto,
    successDescription: 'User successfully updated',
    isAuth: true,
    roles: [RoleEnum.admin],
    queries: [
      { name: 'uuid', type: String, required: true, description: 'User UUID' },
    ],
  })
  async update(
    @Query('uuid', ParseUUIDPipe) uuid: string,
    @Body() updateUserDto: UpdateUserDto
  ): Promise<ReadUserDto> {
    return this.commandBus.execute(new UpdateUserCommand(uuid, updateUserDto));
  }

  /**
   * Executes delete.
   * @param uuid Input parameter for delete.
   * @returns The result of delete.
   */
  @ApiEndpoint({
    method: 'DELETE',
    path: '/delete',
    summary: 'Delete a user by UUID',
    description:
      'Deletes the user associated with the given UUID from the system.',
    operationId: 'deleteUser',
    responseType: DeleteDto,
    isAuth: true,
    successDescription: 'User successfully deleted',
    roles: [RoleEnum.admin],
    queries: [
      { name: 'uuid', type: String, required: true, description: 'User UUID' },
    ],
  })
  async delete(@Query('uuid', ParseUUIDPipe) uuid: string): Promise<DeleteDto> {
    return this.commandBus.execute(new DeleteUserCommand(uuid));
  }
}
