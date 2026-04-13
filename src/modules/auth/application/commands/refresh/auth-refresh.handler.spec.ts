import { INJECTION_TOKENS } from '@/modules/users/domain/constants/injection-token';
import { setupTestEnv } from '@/test/setup/test-env';
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthService } from '../../services/auth.service';
import { AuthRefreshCommand } from './auth-refresh.command';
import { AuthRefreshHandler } from './auth-refresh.handler';

setupTestEnv();

const mockUser = {
  uuid: '550e8400-e29b-41d4-a716-446655440001',
  name: 'John Doe',
  email: 'john@example.com',
  roleUuid: '550e8400-e29b-41d4-a716-446655440002',
  roles: { type: 'admin', name: 'admin' },
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
  deletedAt: null,
};

describe('AuthRefreshHandler', () => {
  let handler: AuthRefreshHandler;

  const mockAuthService = {
    refresh: jest.fn(),
    checkToken: jest.fn(),
  };
  const mockUserRepository = { findByUuid: jest.fn() };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthRefreshHandler,
        { provide: AuthService, useValue: mockAuthService },
        {
          provide: INJECTION_TOKENS.USER_REPOSITORY,
          useValue: mockUserRepository,
        },
      ],
    }).compile();

    handler = module.get(AuthRefreshHandler);
    jest.clearAllMocks();
  });

  it('returns new tokens and user data on valid refresh token', async () => {
    mockAuthService.refresh.mockResolvedValue({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });
    mockAuthService.checkToken.mockReturnValue({ userUuid: mockUser.uuid });
    mockUserRepository.findByUuid.mockResolvedValue(mockUser);

    const result = await handler.execute(
      new AuthRefreshCommand('valid-refresh-token')
    );

    expect(mockAuthService.refresh).toHaveBeenCalledWith('valid-refresh-token');
    expect(mockAuthService.checkToken).toHaveBeenCalledWith('new-access-token');
    expect(mockUserRepository.findByUuid).toHaveBeenCalledWith(mockUser.uuid);
    expect(result.accessToken).toBe('new-access-token');
    expect(result.refreshToken).toBe('new-refresh-token');
    expect(result.user).toMatchObject({
      uuid: mockUser.uuid,
      name: mockUser.name,
      email: mockUser.email,
    });
  });

  it('throws UnauthorizedException when user is not found after token refresh', async () => {
    mockAuthService.refresh.mockResolvedValue({
      accessToken: 'new-access-token',
      refreshToken: 'new-refresh-token',
    });
    mockAuthService.checkToken.mockReturnValue({ userUuid: 'ghost-uuid' });
    mockUserRepository.findByUuid.mockResolvedValue(null);

    await expect(
      handler.execute(new AuthRefreshCommand('valid-refresh-token'))
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      handler.execute(new AuthRefreshCommand('valid-refresh-token'))
    ).rejects.toThrow('User not found');
  });

  it('propagates UnauthorizedException from authService.refresh on expired token', async () => {
    mockAuthService.refresh.mockRejectedValue(
      new UnauthorizedException('Refresh token expired')
    );

    await expect(
      handler.execute(new AuthRefreshCommand('expired-token'))
    ).rejects.toThrow(UnauthorizedException);
  });
});
