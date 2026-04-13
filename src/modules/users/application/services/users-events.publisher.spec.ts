import { InternalServerErrorException } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { UsersEventsPublisher } from './users-events.publisher';

describe('UsersEventsPublisher', () => {
  const payload = {
    eventId: 'evt-1',
    eventType: 'user.created.v1' as const,
    eventVersion: 1,
    occurredAt: new Date().toISOString(),
    source: 'api-gateway' as const,
    correlationId: 'corr-1',
    causationId: null,
    userUuid: 'user-1',
    name: 'John',
    email: 'john@example.com',
    role: null,
    roleUuid: 'role-1',
    createdAt: new Date().toISOString(),
  };

  const client = {
    emit: jest.fn(),
  };
  const metricsService = {
    incrementFailedEvent: jest.fn(),
    incrementPublishedEvent: jest.fn(),
    incrementRetriedEvent: jest.fn(),
  };
  const requestContextService = {
    getRequestId: jest.fn().mockReturnValue('req-1'),
  };
  const eventContractsService = {
    validateUserCreated: jest.fn().mockReturnValue({
      valid: true,
      errors: [],
    }),
  };

  let publisher: UsersEventsPublisher;
  const originalPublishRequired = process.env.EVENTS_PUBLISH_REQUIRED;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EVENTS_PUBLISH_REQUIRED = 'true';
    publisher = new UsersEventsPublisher(
      client as never,
      metricsService as never,
      requestContextService as never,
      eventContractsService as never
    );
  });

  afterAll(() => {
    process.env.EVENTS_PUBLISH_REQUIRED = originalPublishRequired;
  });

  it('should publish user.created successfully', async () => {
    client.emit.mockReturnValue(of(undefined));

    await expect(
      publisher.publishUserCreated(payload)
    ).resolves.toBeUndefined();
    expect(client.emit).toHaveBeenCalledWith('user.created.v1', {
      ...payload,
      correlationId: 'req-1',
    });
  });

  it('should throw after max retries when publish fails', async () => {
    client.emit.mockReturnValue(throwError(() => new Error('broker down')));

    await expect(publisher.publishUserCreated(payload)).rejects.toBeInstanceOf(
      InternalServerErrorException
    );
    expect(client.emit).toHaveBeenCalledTimes(3);
  });
});
