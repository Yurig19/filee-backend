import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { RolesInitializer } from './application/initializers/roles.init';
import { INJECTION_TOKENS } from './domain/constants/injection-token';
import { RoleRepository } from './infrastructure/repositories/role.repository';

@Module({
  imports: [ConfigModule, CqrsModule],
  controllers: [],
  providers: [
    {
      provide: INJECTION_TOKENS.ROLE_REPOSITORY,
      useClass: RoleRepository,
    },
    RolesInitializer,
  ],
  exports: [RolesInitializer, INJECTION_TOKENS.ROLE_REPOSITORY],
})
export class RolesModule {}
