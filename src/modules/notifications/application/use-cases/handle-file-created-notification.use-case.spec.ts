import { HandleFileCreatedNotificationUseCase } from './handle-file-created-notification.use-case';

describe('HandleFileCreatedNotificationUseCase', () => {
  const notificationRepository = {
    create: jest.fn(),
  };
  const notificationsGateway = {
    broadcastFileCreated: jest.fn(),
  };

  let useCase: HandleFileCreatedNotificationUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new HandleFileCreatedNotificationUseCase(
      notificationRepository as never,
      notificationsGateway as never
    );
  });

  it('should broadcast file.created event', async () => {
    const payload = {
      eventId: 'evt-file-1',
      eventType: 'file.created.v1' as const,
      eventVersion: 1,
      occurredAt: new Date().toISOString(),
      source: 'api-gateway' as const,
      correlationId: 'corr-1',
      causationId: null,
      fileUuid: 'file-1',
      filename: 'doc.pdf',
      mimetype: 'application/pdf',
      size: 1024,
      isPrivate: false,
      storage: 's3',
      userUuid: 'user-1',
      createdAt: new Date().toISOString(),
    };

    await useCase.execute(payload);

    expect(notificationRepository.create).toHaveBeenCalledTimes(1);
    expect(notificationsGateway.broadcastFileCreated).toHaveBeenCalledWith(
      payload
    );
  });

  it('should skip persistence when payload has no owner', async () => {
    const payload = {
      eventId: 'evt-file-2',
      eventType: 'file.created.v1' as const,
      eventVersion: 1,
      occurredAt: new Date().toISOString(),
      source: 'api-gateway' as const,
      correlationId: 'corr-2',
      causationId: null,
      fileUuid: 'file-2',
      filename: 'public.pdf',
      mimetype: 'application/pdf',
      size: 1024,
      isPrivate: false,
      storage: 's3',
      userUuid: null,
      createdAt: new Date().toISOString(),
    };

    await useCase.execute(payload);

    expect(notificationRepository.create).not.toHaveBeenCalled();
    expect(notificationsGateway.broadcastFileCreated).toHaveBeenCalledWith(
      payload
    );
  });
});
