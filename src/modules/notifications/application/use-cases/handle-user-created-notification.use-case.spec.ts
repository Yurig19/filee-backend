import { HandleUserCreatedNotificationUseCase } from './handle-user-created-notification.use-case';

describe('HandleUserCreatedNotificationUseCase', () => {
  const sendEmailService = {
    sendTemplateEmail: jest.fn(),
  };
  const notificationRepository = {
    create: jest.fn(),
  };

  const notificationsGateway = {
    broadcastUserCreated: jest.fn(),
  };

  let useCase: HandleUserCreatedNotificationUseCase;

  beforeEach(() => {
    jest.clearAllMocks();
    useCase = new HandleUserCreatedNotificationUseCase(
      sendEmailService as never,
      notificationRepository as never,
      notificationsGateway as never
    );
  });

  it('should send welcome email and broadcast event', async () => {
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

    await useCase.execute(payload);

    expect(sendEmailService.sendTemplateEmail).toHaveBeenCalledWith(
      payload.email,
      'welcome-user',
      { name: payload.name, email: payload.email }
    );
    expect(notificationRepository.create).toHaveBeenCalledTimes(1);
    expect(notificationsGateway.broadcastUserCreated).toHaveBeenCalledWith(
      payload
    );
  });
});
