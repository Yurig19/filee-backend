import { FileCreatedConsumer } from './file-created.consumer';

describe('FileCreatedConsumer', () => {
  const validPayload = {
    eventId: 'evt-file-1',
    eventType: 'file.created.v1' as const,
    eventVersion: 1,
    occurredAt: new Date().toISOString(),
    source: 'api-gateway' as const,
    correlationId: 'corr-1',
    causationId: null,
    fileUuid: 'file-1',
    filename: 'photo.png',
    mimetype: 'image/png',
    size: 20,
    isPrivate: false,
    storage: 'local',
    userUuid: 'user-1',
    createdAt: new Date().toISOString(),
  };

  const configService = { get: jest.fn() };
  const metricsService = {
    incrementFailedEvent: jest.fn(),
    incrementConsumedEvent: jest.fn(),
    incrementRetriedEvent: jest.fn(),
  };
  const eventContractsService = {
    validateFileCreated: jest.fn().mockReturnValue({ valid: true, errors: [] }),
  };
  const useCase = { execute: jest.fn() };

  const ack = jest.fn();
  const nack = jest.fn();
  const publish = jest.fn();

  const buildContext = (headers: Record<string, unknown> = {}) => ({
    getChannelRef: () => ({ ack, nack, publish }),
    getMessage: () => ({
      fields: { routingKey: 'files.events' },
      content: Buffer.from(JSON.stringify(validPayload)),
      properties: { headers },
    }),
  });

  let consumer: FileCreatedConsumer;

  beforeEach(() => {
    jest.clearAllMocks();
    eventContractsService.validateFileCreated.mockReturnValue({
      valid: true,
      errors: [],
    });
    configService.get.mockImplementation((key: string, fallback: unknown) => {
      if (key === 'RABBITMQ_MAX_RETRIES') return 3;
      return fallback;
    });
    consumer = new FileCreatedConsumer(
      configService as never,
      metricsService as never,
      eventContractsService as never,
      useCase as never
    );
  });

  it('acks when processing succeeds', async () => {
    useCase.execute.mockResolvedValue(undefined);
    await consumer.handleFileCreated(validPayload, buildContext() as never);
    expect(useCase.execute).toHaveBeenCalledWith(validPayload);
    expect(ack).toHaveBeenCalledTimes(1);
    expect(nack).not.toHaveBeenCalled();
  });

  it('nacks without requeue when contract is invalid', async () => {
    eventContractsService.validateFileCreated.mockReturnValue({
      valid: false,
      errors: ['eventType must be file.created.v1'],
    });
    await consumer.handleFileCreated(validPayload, buildContext() as never);
    expect(useCase.execute).not.toHaveBeenCalled();
    expect(nack).toHaveBeenCalledWith(expect.anything(), false, false);
    expect(ack).not.toHaveBeenCalled();
  });

  it('republishes with incremented x-retry-count when use case fails below max retries', async () => {
    useCase.execute.mockRejectedValue(new Error('downstream error'));
    await consumer.handleFileCreated(validPayload, buildContext() as never);
    expect(publish).toHaveBeenCalledWith(
      '',
      'files.events',
      expect.any(Buffer),
      expect.objectContaining({
        headers: expect.objectContaining({ 'x-retry-count': 1 }),
      })
    );
    expect(ack).toHaveBeenCalledTimes(1);
    expect(nack).not.toHaveBeenCalled();
  });

  it('nacks to DLQ when max retries is reached', async () => {
    useCase.execute.mockRejectedValue(new Error('downstream error'));
    await consumer.handleFileCreated(
      validPayload,
      buildContext({ 'x-retry-count': 3 }) as never
    );
    expect(nack).toHaveBeenCalledWith(expect.anything(), false, false);
    expect(publish).not.toHaveBeenCalled();
    expect(ack).not.toHaveBeenCalled();
  });
});
