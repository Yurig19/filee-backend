import { EventContractsService } from '@/core/messaging/contracts/event-contracts.service';
import { UserCreatedEventPayload } from '@/core/messaging/contracts/user-created.event';
import { InternalServerErrorException } from '@nestjs/common';
import { of } from 'rxjs';
import { UsersEventsPublisher } from './users-events.publisher';

const buildValidPayload = (): UserCreatedEventPayload => ({
  eventId: '550e8400-e29b-41d4-a716-446655440000',
  eventType: 'user.created.v1',
  eventVersion: 1,
  occurredAt: new Date().toISOString(),
  source: 'api-gateway',
  correlationId: '550e8400-e29b-41d4-a716-446655440001',
  causationId: null,
  userUuid: '550e8400-e29b-41d4-a716-446655440002',
  name: 'Jane Doe',
  email: 'jane@example.com',
  role: null,
  roleUuid: '550e8400-e29b-41d4-a716-446655440003',
  createdAt: new Date().toISOString(),
});

describe('UsersEventsPublisher — contract conformance', () => {
  const client = { emit: jest.fn().mockReturnValue(of(undefined)) };
  const metricsService = {
    incrementFailedEvent: jest.fn(),
    incrementPublishedEvent: jest.fn(),
    incrementRetriedEvent: jest.fn(),
  };
  const requestContextService = {
    getRequestId: jest.fn().mockReturnValue(null),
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
      new EventContractsService()
    );
  });

  afterAll(() => {
    process.env.EVENTS_PUBLISH_REQUIRED = originalPublishRequired;
  });

  it('publishes without error when payload satisfies the user.created.v1 contract', async () => {
    await expect(
      publisher.publishUserCreated(buildValidPayload())
    ).resolves.toBeUndefined();
    expect(client.emit).toHaveBeenCalledTimes(1);
    expect(client.emit).toHaveBeenCalledWith(
      'user.created.v1',
      expect.objectContaining({
        eventType: 'user.created.v1',
        eventVersion: 1,
        source: 'api-gateway',
      })
    );
  });

  it('sets correlationId from requestContextService when available', async () => {
    requestContextService.getRequestId.mockReturnValue('req-context-id');
    await publisher.publishUserCreated(buildValidPayload());
    expect(client.emit).toHaveBeenCalledWith(
      'user.created.v1',
      expect.objectContaining({ correlationId: 'req-context-id' })
    );
  });

  it('falls back to payload eventId as correlationId when request context is empty', async () => {
    requestContextService.getRequestId.mockReturnValue(null);
    const payload = buildValidPayload();
    await publisher.publishUserCreated(payload);
    expect(client.emit).toHaveBeenCalledWith(
      'user.created.v1',
      expect.objectContaining({ correlationId: payload.eventId })
    );
  });

  it('throws without emitting when eventType violates the contract', async () => {
    const invalid = {
      ...buildValidPayload(),
      eventType: 'user.created' as never,
    };
    await expect(publisher.publishUserCreated(invalid)).rejects.toBeInstanceOf(
      InternalServerErrorException
    );
    expect(client.emit).not.toHaveBeenCalled();
  });

  it('throws without emitting when a required field is absent', async () => {
    const { name: _removed, ...invalid } = buildValidPayload();
    await expect(
      publisher.publishUserCreated(invalid as never)
    ).rejects.toBeInstanceOf(InternalServerErrorException);
    expect(client.emit).not.toHaveBeenCalled();
  });

  it('throws without emitting when eventVersion is unsupported', async () => {
    const invalid = { ...buildValidPayload(), eventVersion: 99 as never };
    await expect(publisher.publishUserCreated(invalid)).rejects.toBeInstanceOf(
      InternalServerErrorException
    );
    expect(client.emit).not.toHaveBeenCalled();
  });
});
