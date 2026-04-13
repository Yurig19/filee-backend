import { EnvSchema } from '@/core/config/env/env.schema';
import { Global, Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { RolesModule } from '../roles/roles.module';
import { CreateUserHandler } from './application/commands/create/create-user.handler';
import { DeleteUserHandler } from './application/commands/delete/delete-user.handler';
import { UpdateUserHandler } from './application/commands/update/update-user.handler';
import { UserCreatedDomainEventHandler } from './application/event-handlers/user-created.domain-event.handler';
import { UserInitializer } from './application/initializers/user.init';
import { UserByUuidHandler } from './application/queries/get-by-uuid/user-by-uuid.handler';
import { ListUserHandler } from './application/queries/list/list-user.handler';
import { UsersEventsPublisher } from './application/services/users-events.publisher';
import { INJECTION_TOKENS } from './domain/constants/injection-token';
import { USERS_MESSAGING_TOKENS } from './domain/constants/messaging-token';
import { UsersController } from './http/users.controller';
import { UserRepository } from './infrastructure/repositories/user.repository';

const queriesHandlers = [ListUserHandler, UserByUuidHandler];
const commandsHandlers = [
  CreateUserHandler,
  UpdateUserHandler,
  DeleteUserHandler,
];
const eventHandlers = [UserCreatedDomainEventHandler];

@Global()
@Module({
  imports: [
    CqrsModule,
    RolesModule,
    ConfigModule,
    ClientsModule.registerAsync([
      {
        name: USERS_MESSAGING_TOKENS.USERS_EVENTS_CLIENT,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService<EnvSchema>) => ({
          transport: Transport.RMQ,
          options: {
            urls: [
              configService.get<string>(
                'RABBITMQ_URL',
                'amqp://guest:guest@localhost:5672'
              ),
            ],
            queue: configService.get<string>(
              'RABBITMQ_USERS_QUEUE',
              'users.events'
            ),
            queueOptions: {
              durable: true,
            },
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [UsersController],
  providers: [
    {
      provide: INJECTION_TOKENS.USER_REPOSITORY,
      useClass: UserRepository,
    },
    ...commandsHandlers,
    ...queriesHandlers,
    ...eventHandlers,
    UserInitializer,
    UsersEventsPublisher,
  ],
  exports: [
    UserInitializer,
    INJECTION_TOKENS.USER_REPOSITORY,
    UsersEventsPublisher,
  ],
})
export class UserModule {}
