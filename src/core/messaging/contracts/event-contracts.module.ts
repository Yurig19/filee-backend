import { Global, Module } from '@nestjs/common';
import { EventContractsService } from './event-contracts.service';

@Global()
@Module({
  providers: [EventContractsService],
  exports: [EventContractsService],
})
export class EventContractsModule {}
