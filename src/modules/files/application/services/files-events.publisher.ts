import { EventContractsService } from '@/core/messaging/contracts/event-contracts.service';
import { FileCreatedEventPayload } from '@/core/messaging/contracts/file-created.event';
import { FILE_CREATED_EVENT } from '@/core/messaging/events';
import { MetricsService } from '@/core/observability/metrics.service';
import { RequestContextService } from '@/core/observability/request-context.service';
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { FILES_MESSAGING_TOKENS } from '../../domain/constants/messaging-token';

@Injectable()
export class FilesEventsPublisher {
  private readonly logger = new Logger(FilesEventsPublisher.name);
  private readonly maxRetries = 3;

  constructor(
    @Inject(FILES_MESSAGING_TOKENS.FILES_EVENTS_CLIENT)
    private readonly client: ClientProxy,
    private readonly metricsService: MetricsService,
    private readonly requestContextService: RequestContextService,
    private readonly eventContractsService: EventContractsService
  ) {}

  async publishFileCreated(payload: FileCreatedEventPayload): Promise<void> {
    if (process.env.EVENTS_PUBLISH_REQUIRED === 'false') {
      return;
    }

    const correlationId =
      this.requestContextService.getRequestId() ?? payload.eventId;
    const eventPayload: FileCreatedEventPayload = {
      ...payload,
      correlationId,
      causationId: payload.causationId ?? null,
    };
    const contractValidation =
      this.eventContractsService.validateFileCreated(eventPayload);

    if (!contractValidation.valid) {
      this.metricsService.incrementFailedEvent(FILE_CREATED_EVENT, 'publish');
      throw new InternalServerErrorException(
        `Invalid file.created payload: ${contractValidation.errors.join(', ')}`
      );
    }

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        await firstValueFrom(
          this.client.emit(FILE_CREATED_EVENT, eventPayload)
        );
        this.metricsService.incrementPublishedEvent(
          FILE_CREATED_EVENT,
          'success'
        );
        return;
      } catch (error) {
        this.metricsService.incrementFailedEvent(FILE_CREATED_EVENT, 'publish');
        this.logger.error(
          `Failed to publish file.created event (attempt ${attempt}/${this.maxRetries}).`,
          error
        );

        if (attempt === this.maxRetries) {
          this.metricsService.incrementPublishedEvent(
            FILE_CREATED_EVENT,
            'error'
          );
          throw new InternalServerErrorException(
            'Failed to publish file.created event.'
          );
        }

        this.metricsService.incrementRetriedEvent(
          FILE_CREATED_EVENT,
          'publish'
        );
        await new Promise((resolve) => setTimeout(resolve, attempt * 200));
      }
    }
  }
}
