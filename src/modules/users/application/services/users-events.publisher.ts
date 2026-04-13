import { EventContractsService } from '@/core/messaging/contracts/event-contracts.service';
import { UserCreatedEventPayload } from '@/core/messaging/contracts/user-created.event';
import { USER_CREATED_EVENT } from '@/core/messaging/events';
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
import { USERS_MESSAGING_TOKENS } from '../../domain/constants/messaging-token';

@Injectable()
export class UsersEventsPublisher {
  private readonly logger = new Logger(UsersEventsPublisher.name);
  private readonly maxRetries = 3;

  constructor(
    @Inject(USERS_MESSAGING_TOKENS.USERS_EVENTS_CLIENT)
    private readonly client: ClientProxy,
    private readonly metricsService: MetricsService,
    private readonly requestContextService: RequestContextService,
    private readonly eventContractsService: EventContractsService
  ) {}

  async publishUserCreated(payload: UserCreatedEventPayload): Promise<void> {
    if (process.env.EVENTS_PUBLISH_REQUIRED === 'false') {
      return;
    }

    const correlationId =
      this.requestContextService.getRequestId() ?? payload.eventId;
    const eventPayload: UserCreatedEventPayload = {
      ...payload,
      correlationId,
      causationId: payload.causationId ?? null,
    };
    const contractValidation =
      this.eventContractsService.validateUserCreated(eventPayload);

    if (!contractValidation.valid) {
      this.metricsService.incrementFailedEvent(USER_CREATED_EVENT, 'publish');
      throw new InternalServerErrorException(
        `Invalid user.created payload: ${contractValidation.errors.join(', ')}`
      );
    }

    for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
      try {
        await firstValueFrom(
          this.client.emit(USER_CREATED_EVENT, eventPayload)
        );
        this.metricsService.incrementPublishedEvent(
          USER_CREATED_EVENT,
          'success'
        );
        return;
      } catch (error) {
        this.metricsService.incrementFailedEvent(USER_CREATED_EVENT, 'publish');
        this.logger.error(
          `Failed to publish user.created event (attempt ${attempt}/${this.maxRetries}).`,
          error
        );

        if (attempt === this.maxRetries) {
          this.metricsService.incrementPublishedEvent(
            USER_CREATED_EVENT,
            'error'
          );
          throw new InternalServerErrorException(
            'Failed to publish user.created event.'
          );
        }

        this.metricsService.incrementRetriedEvent(
          USER_CREATED_EVENT,
          'publish'
        );
        await new Promise((resolve) => setTimeout(resolve, attempt * 200));
      }
    }
  }
}
