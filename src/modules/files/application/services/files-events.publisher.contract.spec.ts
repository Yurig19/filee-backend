import { EventContractsService } from '@/core/messaging/contracts/event-contracts.service';
import { FileCreatedEventPayload } from '@/core/messaging/contracts/file-created.event';
import { InternalServerErrorException } from '@nestjs/common';
import { of } from 'rxjs';
import { FilesEventsPublisher } from './files-events.publisher';

const buildValidPayload = (): FileCreatedEventPayload => ({
  eventId: '550e8400-e29b-41d4-a716-446655440010',
  eventType: 'file.created.v1',
  eventVersion: 1,
  occurredAt: new Date().toISOString(),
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
  createdAt: new Date().toISOString(),
});

describe('FilesEventsPublisher — contract conformance', () => {
  const client = { emit: jest.fn().mockReturnValue(of(undefined)) };
  const metricsService = {
    incrementFailedEvent: jest.fn(),
    incrementPublishedEvent: jest.fn(),
    incrementRetriedEvent: jest.fn(),
  };
  const requestContextService = {
    getRequestId: jest.fn().mockReturnValue(null),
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
      new EventContractsService()
    );
  });

  afterAll(() => {
    process.env.EVENTS_PUBLISH_REQUIRED = originalPublishRequired;
  });

  it('publishes without error when payload satisfies the file.created.v1 contract', async () => {
    await expect(
      publisher.publishFileCreated(buildValidPayload())
    ).resolves.toBeUndefined();
    expect(client.emit).toHaveBeenCalledTimes(1);
    expect(client.emit).toHaveBeenCalledWith(
      'file.created.v1',
      expect.objectContaining({
        eventType: 'file.created.v1',
        eventVersion: 1,
        source: 'api-gateway',
      })
    );
  });

  it('publishes when userUuid is null (file without owner)', async () => {
    const payload = { ...buildValidPayload(), userUuid: null };
    await expect(
      publisher.publishFileCreated(payload)
    ).resolves.toBeUndefined();
    expect(client.emit).toHaveBeenCalledTimes(1);
  });

  it('sets correlationId from requestContextService when available', async () => {
    requestContextService.getRequestId.mockReturnValue('req-context-id');
    await publisher.publishFileCreated(buildValidPayload());
    expect(client.emit).toHaveBeenCalledWith(
      'file.created.v1',
      expect.objectContaining({ correlationId: 'req-context-id' })
    );
  });

  it('falls back to payload eventId as correlationId when request context is empty', async () => {
    requestContextService.getRequestId.mockReturnValue(null);
    const payload = buildValidPayload();
    await publisher.publishFileCreated(payload);
    expect(client.emit).toHaveBeenCalledWith(
      'file.created.v1',
      expect.objectContaining({ correlationId: payload.eventId })
    );
  });

  it('throws without emitting when eventType violates the contract', async () => {
    const invalid = {
      ...buildValidPayload(),
      eventType: 'file.created' as never,
    };
    await expect(publisher.publishFileCreated(invalid)).rejects.toBeInstanceOf(
      InternalServerErrorException
    );
    expect(client.emit).not.toHaveBeenCalled();
  });

  it('throws without emitting when a required field is absent', async () => {
    const { filename: _removed, ...invalid } = buildValidPayload();
    await expect(
      publisher.publishFileCreated(invalid as never)
    ).rejects.toBeInstanceOf(InternalServerErrorException);
    expect(client.emit).not.toHaveBeenCalled();
  });

  it('throws without emitting when size is negative', async () => {
    const invalid = { ...buildValidPayload(), size: -1 };
    await expect(publisher.publishFileCreated(invalid)).rejects.toBeInstanceOf(
      InternalServerErrorException
    );
    expect(client.emit).not.toHaveBeenCalled();
  });
});
