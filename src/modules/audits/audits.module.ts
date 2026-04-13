import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { AuditsListHandler } from './application/queries/list/list-audits.handler';
import { INJECTION_TOKENS } from './domain/constants/injection-token';
import { AuditsController } from './http/audits.controller';
import { AuditRepository } from './infrastructure/repositories/audit.repository';

const handlers = [AuditsListHandler];

@Module({
  imports: [CqrsModule],
  controllers: [AuditsController],
  providers: [
    {
      provide: INJECTION_TOKENS.AUDIT_REPOSITORY,
      useClass: AuditRepository,
    },
    ...handlers,
  ],
  exports: [INJECTION_TOKENS.AUDIT_REPOSITORY],
})
export class AuditsModule {}
