import { EventContractsService } from '@/core/messaging/contracts/event-contracts.service';
import { UserCreatedEventPayload } from '@/core/messaging/contracts/user-created.event';
import { RmqContext } from '@nestjs/microservices';
import { UserCreatedConsumer } from './user-created.consumer';

const buildValidPayload = (): UserCreatedEventPayload => ({
  eventId: '550e8400-e29b-41d4-a716-446655440000',
  eventType: 'user.created.v1',
  eventVersion: 1,
  occurredAt: '2026-04-12T00:00:00.000Z',
  source: 'api-gateway',
  correlationId: '550e8400-e29b-41d4-a716-446655440001',
  causationId: null,
  userUuid: '550e8400-e29b-41d4-a716-446655440002',
  name: 'Jane Doe',
  email: 'jane@example.com',
  role: null,
  roleUuid: '550e8400-e29b-41d4-a716-446655440003',
  createdAt: '2026-04-12T00:00:00.000Z',
});

const buildContext = (headers: Record<string, unknown> = {}) => {
  const channel = { ack: jest.fn(), nack: jest.fn(), publish: jest.fn() };
  const message = {
    fields: { routingKey: 'users.events' },
    content: Buffer.from(JSON.stringify(buildValidPayload())),
    properties: { headers },
  };
  const context = {
    getChannelRef: () => channel,
    getMessage: () => message,
  } as unknown as RmqContext;
  return { channel, message, context };
};

describe('UserCreatedConsumer — contract enforcement', () => {
  const configService = { get: jest.fn().mockReturnValue(3) };
  const metricsService = {
    incrementFailedEvent: jest.fn(),
    incrementConsumedEvent: jest.fn(),
    incrementRetriedEvent: jest.fn(),
  };
  const handleUseCase = { execute: jest.fn().mockResolvedValue(undefined) };

  let consumer: UserCreatedConsumer;

  beforeEach(() => {
    jest.clearAllMocks();
    consumer = new UserCreatedConsumer(
      configService as never,
      metricsService as never,
      new EventContractsService(),
      handleUseCase as never
    );
  });

  it('acks and calls the use case when payload satisfies the contract', async () => {
    const { channel, context } = buildContext();
    await consumer.handleUserCreated(buildValidPayload(), context);
    expect(handleUseCase.execute).toHaveBeenCalledTimes(1);
    expect(channel.ack).toHaveBeenCalledTimes(1);
    expect(channel.nack).not.toHaveBeenCalled();
  });

  it('nacks without calling the use case when eventType is wrong', async () => {
    const { channel, context } = buildContext();
    const invalid = {
      ...buildValidPayload(),
      eventType: 'user.created' as never,
    };
    await consumer.handleUserCreated(invalid, context);
    expect(handleUseCase.execute).not.toHaveBeenCalled();
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
    expect(channel.ack).not.toHaveBeenCalled();
  });

  it('nacks without calling the use case when a required field is missing', async () => {
    const { channel, context } = buildContext();
    const { email: _removed, ...invalid } = buildValidPayload();
    await consumer.handleUserCreated(invalid as never, context);
    expect(handleUseCase.execute).not.toHaveBeenCalled();
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
  });

  it('nacks without calling the use case when eventVersion is unsupported', async () => {
    const { channel, context } = buildContext();
    const invalid = { ...buildValidPayload(), eventVersion: 99 as never };
    await consumer.handleUserCreated(invalid, context);
    expect(handleUseCase.execute).not.toHaveBeenCalled();
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
  });

  it('nacks without calling the use case when source is not api-gateway', async () => {
    const { channel, context } = buildContext();
    const invalid = {
      ...buildValidPayload(),
      source: 'unknown-service' as never,
    };
    await consumer.handleUserCreated(invalid, context);
    expect(handleUseCase.execute).not.toHaveBeenCalled();
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
  });

  it('republishes with incremented x-retry-count when the use case throws', async () => {
    const { channel, context } = buildContext();
    handleUseCase.execute.mockRejectedValueOnce(new Error('db timeout'));
    await consumer.handleUserCreated(buildValidPayload(), context);
    expect(channel.publish).toHaveBeenCalledWith(
      '',
      'users.events',
      expect.any(Buffer),
      expect.objectContaining({
        headers: expect.objectContaining({ 'x-retry-count': 1 }),
      })
    );
    expect(channel.ack).toHaveBeenCalledTimes(1);
    expect(channel.nack).not.toHaveBeenCalled();
  });

  it('nacks to DLQ after max retries are exhausted', async () => {
    const { channel, message, context } = buildContext({ 'x-retry-count': 3 });
    void message;
    handleUseCase.execute.mockRejectedValueOnce(
      new Error('persistent failure')
    );
    await consumer.handleUserCreated(buildValidPayload(), context);
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
    expect(channel.publish).not.toHaveBeenCalled();
  });
});
