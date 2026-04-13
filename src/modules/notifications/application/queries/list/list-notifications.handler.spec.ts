import { ListNotificationsHandler } from './list-notifications.handler';
import { ListNotificationsQuery } from './list-notifications.query';

describe('ListNotificationsHandler', () => {
  const notificationsRepository = {
    findManyByUserUuidWithPagination: jest.fn(),
  };

  let handler: ListNotificationsHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    handler = new ListNotificationsHandler(notificationsRepository as never);
  });

  it('should list user notifications with pagination and filters', async () => {
    const now = new Date();

    notificationsRepository.findManyByUserUuidWithPagination.mockResolvedValue({
      notifications: [
        {
          uuid: 'notif-1',
          type: 'user.created',
          title: 'Conta criada',
          message: 'Bem-vindo',
          payload: { eventId: 'evt-1' },
          isRead: false,
          readAt: null,
          userUuid: 'user-1',
          createdAt: now,
          updatedAt: now,
        },
      ],
      total: 1,
    });

    const result = await handler.execute(
      new ListNotificationsQuery('user-1', 1, 10, 'user.created', false)
    );

    expect(
      notificationsRepository.findManyByUserUuidWithPagination
    ).toHaveBeenCalledWith({
      userUuid: 'user-1',
      skip: 0,
      take: 10,
      where: {
        type: 'user.created',
        isRead: false,
      },
    });

    expect(result.total).toBe(1);
    expect(result.actualPage).toBe(1);
    expect(result.totalPages).toBe(1);
    expect(result.data).toHaveLength(1);
    expect(result.data[0].uuid).toBe('notif-1');
  });
});
