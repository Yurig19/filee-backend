import { EnvSchema } from '@/core/config/env/env.schema';
import { EventContractsService } from '@/core/messaging/contracts/event-contracts.service';
import { UserCreatedEventPayload } from '@/core/messaging/contracts/user-created.event';
import { USER_CREATED_EVENT } from '@/core/messaging/events';
import { MetricsService } from '@/core/observability/metrics.service';
import { Controller, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Ctx, EventPattern, Payload, RmqContext } from '@nestjs/microservices';
import { HandleUserCreatedNotificationUseCase } from '../../application/use-cases/handle-user-created-notification.use-case';

@Controller()
export class UserCreatedConsumer {
  private readonly logger = new Logger(UserCreatedConsumer.name);

  constructor(
    private readonly configService: ConfigService<EnvSchema>,
    private readonly metricsService: MetricsService,
    private readonly eventContractsService: EventContractsService,
    private readonly handleUserCreatedNotificationUseCase: HandleUserCreatedNotificationUseCase
  ) {}

  @EventPattern(USER_CREATED_EVENT)
  async handleUserCreated(
    @Payload() payload: UserCreatedEventPayload,
    @Ctx() context: RmqContext
  ): Promise<void> {
    const channel = context.getChannelRef();
    const message = context.getMessage();
    const contractValidation =
      this.eventContractsService.validateUserCreated(payload);

    if (!contractValidation.valid) {
      this.metricsService.incrementFailedEvent(USER_CREATED_EVENT, 'consume');
      this.metricsService.incrementConsumedEvent(USER_CREATED_EVENT, 'dropped');
      this.logger.error(
        `Invalid user.created payload, dropping message: ${contractValidation.errors.join(', ')}`
      );
      channel.nack(message, false, false);
      return;
    }

    try {
      await this.handleUserCreatedNotificationUseCase.execute(payload);
      this.metricsService.incrementConsumedEvent(USER_CREATED_EVENT, 'success');
      channel.ack(message);
    } catch (error) {
      this.metricsService.incrementFailedEvent(USER_CREATED_EVENT, 'consume');
      this.logger.error('Failed to process user.created event.', error);

      const maxRetries = this.configService.get<number>(
        'RABBITMQ_MAX_RETRIES',
        3
      );
      const headers = (message?.properties?.headers ?? {}) as Record<
        string,
        unknown
      >;
      const retryCount = Number(headers['x-retry-count'] ?? 0);

      if (retryCount < maxRetries) {
        const baseDelayMs = Number.parseInt(
          this.configService.get<string>(
            'RABBITMQ_RETRY_BASE_DELAY_MS',
            '1000'
          ),
          10
        );
        const maxDelayMs = Number.parseInt(
          this.configService.get<string>(
            'RABBITMQ_RETRY_MAX_DELAY_MS',
            '30000'
          ),
          10
        );
        const backoffMs = Math.min(baseDelayMs * 2 ** retryCount, maxDelayMs);
        await new Promise((resolve) => setTimeout(resolve, backoffMs));

        channel.publish('', message.fields.routingKey, message.content, {
          ...message.properties,
          headers: { ...headers, 'x-retry-count': retryCount + 1 },
        });
        channel.ack(message);
        this.metricsService.incrementRetriedEvent(
          USER_CREATED_EVENT,
          'consume'
        );
        this.metricsService.incrementConsumedEvent(USER_CREATED_EVENT, 'error');
        this.logger.warn(
          `Retrying user.created (attempt ${retryCount + 1}/${maxRetries}, backoff=${backoffMs}ms, eventId=${payload.eventId ?? 'unknown'}).`
        );
      } else {
        channel.nack(message, false, false);
        this.metricsService.incrementConsumedEvent(
          USER_CREATED_EVENT,
          'dropped'
        );
        this.logger.error(
          `Dropping user.created after ${retryCount} retries (eventId=${payload.eventId ?? 'unknown'}, correlationId=${payload.correlationId}).`
        );
      }
    }
  }
}
