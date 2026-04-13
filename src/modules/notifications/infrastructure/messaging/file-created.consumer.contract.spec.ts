import { EventContractsService } from '@/core/messaging/contracts/event-contracts.service';
import { FileCreatedEventPayload } from '@/core/messaging/contracts/file-created.event';
import { RmqContext } from '@nestjs/microservices';
import { FileCreatedConsumer } from './file-created.consumer';

const buildValidPayload = (): FileCreatedEventPayload => ({
  eventId: '550e8400-e29b-41d4-a716-446655440010',
  eventType: 'file.created.v1',
  eventVersion: 1,
  occurredAt: '2026-04-12T00:00:00.000Z',
  source: 'api-gateway',
  correlationId: '550e8400-e29b-41d4-a716-446655440011',
  causationId: null,
  fileUuid: '550e8400-e29b-41d4-a716-446655440012',
  filename: 'photo.png',
  mimetype: 'image/png',
  size: 204800,
  isPrivate: false,
  storage: 'local',
  userUuid: '550e8400-e29b-41d4-a716-446655440013',
  createdAt: '2026-04-12T00:00:00.000Z',
});

const buildContext = (headers: Record<string, unknown> = {}) => {
  const channel = { ack: jest.fn(), nack: jest.fn(), publish: jest.fn() };
  const message = {
    fields: { routingKey: 'files.events' },
    content: Buffer.from(JSON.stringify(buildValidPayload())),
    properties: { headers },
  };
  const context = {
    getChannelRef: () => channel,
    getMessage: () => message,
  } as unknown as RmqContext;
  return { channel, message, context };
};

describe('FileCreatedConsumer — contract enforcement', () => {
  const configService = { get: jest.fn().mockReturnValue(3) };
  const metricsService = {
    incrementFailedEvent: jest.fn(),
    incrementConsumedEvent: jest.fn(),
    incrementRetriedEvent: jest.fn(),
  };
  const handleUseCase = { execute: jest.fn().mockResolvedValue(undefined) };

  let consumer: FileCreatedConsumer;

  beforeEach(() => {
    jest.clearAllMocks();
    consumer = new FileCreatedConsumer(
      configService as never,
      metricsService as never,
      new EventContractsService(),
      handleUseCase as never
    );
  });

  it('acks and calls the use case when payload satisfies the contract', async () => {
    const { channel, context } = buildContext();
    await consumer.handleFileCreated(buildValidPayload(), context);
    expect(handleUseCase.execute).toHaveBeenCalledTimes(1);
    expect(channel.ack).toHaveBeenCalledTimes(1);
    expect(channel.nack).not.toHaveBeenCalled();
  });

  it('acks when userUuid is null (file without owner)', async () => {
    const { channel, context } = buildContext();
    const payload = { ...buildValidPayload(), userUuid: null };
    await consumer.handleFileCreated(payload, context);
    expect(handleUseCase.execute).toHaveBeenCalledTimes(1);
    expect(channel.ack).toHaveBeenCalledTimes(1);
  });

  it('nacks without calling the use case when eventType is wrong', async () => {
    const { channel, context } = buildContext();
    const invalid = {
      ...buildValidPayload(),
      eventType: 'file.created' as never,
    };
    await consumer.handleFileCreated(invalid, context);
    expect(handleUseCase.execute).not.toHaveBeenCalled();
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
    expect(channel.ack).not.toHaveBeenCalled();
  });

  it('nacks without calling the use case when a required field is missing', async () => {
    const { channel, context } = buildContext();
    const { filename: _removed, ...invalid } = buildValidPayload();
    await consumer.handleFileCreated(invalid as never, context);
    expect(handleUseCase.execute).not.toHaveBeenCalled();
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
  });

  it('nacks without calling the use case when size is negative', async () => {
    const { channel, context } = buildContext();
    const invalid = { ...buildValidPayload(), size: -5 };
    await consumer.handleFileCreated(invalid, context);
    expect(handleUseCase.execute).not.toHaveBeenCalled();
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
  });

  it('nacks without calling the use case when isPrivate is not boolean', async () => {
    const { channel, context } = buildContext();
    const invalid = { ...buildValidPayload(), isPrivate: 'yes' as never };
    await consumer.handleFileCreated(invalid, context);
    expect(handleUseCase.execute).not.toHaveBeenCalled();
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
  });

  it('republishes with incremented x-retry-count when the use case throws', async () => {
    const { channel, context } = buildContext();
    handleUseCase.execute.mockRejectedValueOnce(new Error('db timeout'));
    await consumer.handleFileCreated(buildValidPayload(), context);
    expect(channel.publish).toHaveBeenCalledWith(
      '',
      'files.events',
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
    await consumer.handleFileCreated(buildValidPayload(), context);
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
    expect(channel.publish).not.toHaveBeenCalled();
  });
});
