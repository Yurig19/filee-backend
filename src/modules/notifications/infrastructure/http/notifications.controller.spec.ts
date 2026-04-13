import { setupTestEnv } from '@/test/setup/test-env';
import { UnauthorizedException } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
import { Test } from '@nestjs/testing';
import { ListNotificationsQuery } from '../../application/queries/list/list-notifications.query';
import { NotificationsJwtGuard } from './guards/notifications-jwt.guard';
import { NotificationsController } from './notifications.controller';

setupTestEnv();

const mockQueryBus = { execute: jest.fn() };

const mockListResult = {
  notifications: [],
  total: 0,
  page: 1,
  dataPerPage: 10,
};

// biome-ignore lint/suspicious/noExplicitAny: test stub — only user field is exercised
const makeReq = (user?: unknown): any => ({ user });

describe('NotificationsController', () => {
  let controller: NotificationsController;

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [NotificationsController],
      providers: [{ provide: QueryBus, useValue: mockQueryBus }],
    })
      .overrideGuard(NotificationsJwtGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get(NotificationsController);
    jest.clearAllMocks();
  });

  it('dispatches ListNotificationsQuery with correct params and returns result', async () => {
    mockQueryBus.execute.mockResolvedValue(mockListResult);

    const result = await controller.list(
      makeReq({ userUuid: 'user-uuid-123' }),
      1,
      10,
      'system',
      undefined
    );

    expect(mockQueryBus.execute).toHaveBeenCalledWith(
      expect.any(ListNotificationsQuery)
    );

    const query: ListNotificationsQuery = mockQueryBus.execute.mock.calls[0][0];
    expect(query.userUuid).toBe('user-uuid-123');
    expect(query.page).toBe(1);
    expect(query.dataPerPage).toBe(10);
    expect(query.type).toBe('system');
    expect(query.isRead).toBeUndefined();

    expect(result).toBe(mockListResult);
  });

  it('throws UnauthorizedException when request user context is missing', async () => {
    await expect(
      controller.list(makeReq(undefined), 1, 10, undefined, undefined)
    ).rejects.toThrow(UnauthorizedException);
  });

  it('throws UnauthorizedException when userUuid is missing from context', async () => {
    await expect(
      controller.list(makeReq({}), 1, 10, undefined, undefined)
    ).rejects.toThrow(UnauthorizedException);
  });
});
