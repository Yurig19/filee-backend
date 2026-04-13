import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { LogsListHandler } from './application/queries/list/logs-list.handler';
import { INJECTION_TOKENS } from './domain/constants/injection-token';
import { LogsController } from './http/logs.controller';
import { LogRepository } from './infrastructure/repositories/log.repository';

const handlers = [LogsListHandler];

@Module({
  imports: [CqrsModule],
  controllers: [LogsController],
  providers: [
    {
      provide: INJECTION_TOKENS.LOG_REPOSITORY,
      useClass: LogRepository,
    },
    ...handlers,
  ],
  exports: [INJECTION_TOKENS.LOG_REPOSITORY],
})
export class LogsModule {}
