import { InternalServerErrorException } from '@nestjs/common';
import { of, throwError } from 'rxjs';
import { FilesEventsPublisher } from './files-events.publisher';

describe('FilesEventsPublisher', () => {
  const payload = {
    eventId: 'evt-file-1',
    eventType: 'file.created.v1' as const,
    eventVersion: 1,
    occurredAt: new Date().toISOString(),
    source: 'api-gateway' as const,
    correlationId: 'corr-1',
    causationId: null,
    fileUuid: 'file-1',
    filename: 'document.pdf',
    mimetype: 'application/pdf',
    size: 1024,
    isPrivate: false,
    storage: 's3',
    userUuid: 'user-1',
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
    validateFileCreated: jest.fn().mockReturnValue({
      valid: true,
      errors: [],
    }),
  };

  let publisher: FilesEventsPublisher;
  const originalPublishRequired = process.env.EVENTS_PUBLISH_REQUIRED;

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.EVENTS_PUBLISH_REQUIRED = 'true';
    publisher = new FilesEventsPublisher(
      client as never,
      metricsService as never,
      requestContextService as never,
      eventContractsService as never
    );
  });

  afterAll(() => {
    process.env.EVENTS_PUBLISH_REQUIRED = originalPublishRequired;
  });

  it('should publish file.created successfully', async () => {
    client.emit.mockReturnValue(of(undefined));

    await expect(
      publisher.publishFileCreated(payload)
    ).resolves.toBeUndefined();
    expect(client.emit).toHaveBeenCalledWith('file.created.v1', {
      ...payload,
      correlationId: 'req-1',
    });
  });

  it('should throw after max retries when publish fails', async () => {
    client.emit.mockReturnValue(throwError(() => new Error('broker down')));

    await expect(publisher.publishFileCreated(payload)).rejects.toBeInstanceOf(
      InternalServerErrorException
    );
    expect(client.emit).toHaveBeenCalledTimes(3);
  });
});
