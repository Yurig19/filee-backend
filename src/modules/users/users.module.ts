import { Global, Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { RolesModule } from '../roles/roles.module';
import { CreateUserHandler } from './application/commands/create/create-user.handler';
import { DeleteUserHandler } from './application/commands/delete/delete-user.handler';
import { UpdateUserHandler } from './application/commands/update/update-user.handler';
import { UserInitializer } from './application/initializers/user.init';
import { UserByUuidHandler } from './application/queries/get-by-uuid/user-by-uuid.handler';
import { ListUserHandler } from './application/queries/list/list-user.handler';
import { INJECTION_TOKENS } from './domain/constants/injection-token';
import { UsersController } from './http/users.controller';
import { UserRepository } from './infrastructure/repositories/user.repository';

const queriesHandlers = [ListUserHandler, UserByUuidHandler];
const commandsHandlers = [
  CreateUserHandler,
  UpdateUserHandler,
  DeleteUserHandler,
];

@Global()
@Module({
  imports: [CqrsModule, RolesModule],
  controllers: [UsersController],
  providers: [
    {
      provide: INJECTION_TOKENS.USER_REPOSITORY,
      useClass: UserRepository,
    },
    ...commandsHandlers,
    ...queriesHandlers,
    UserInitializer,
  ],
  exports: [UserInitializer, INJECTION_TOKENS.USER_REPOSITORY],
})
export class UserModule {}
