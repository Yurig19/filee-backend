import { setupTestEnv } from '@/test/setup/test-env';
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthService } from '../../services/auth.service';
import { AuthLogoutCommand } from './auth-logout.command';
import { AuthLogoutHandler } from './auth-logout.handler';

setupTestEnv();

describe('AuthLogoutHandler', () => {
  let handler: AuthLogoutHandler;
  const mockAuthService = { logout: jest.fn() };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthLogoutHandler,
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compile();

    handler = module.get(AuthLogoutHandler);
    jest.clearAllMocks();
  });

  it('calls authService.logout with the refresh token and returns success message', async () => {
    mockAuthService.logout.mockResolvedValue(undefined);

    const result = await handler.execute(
      new AuthLogoutCommand('refresh-token-abc')
    );

    expect(mockAuthService.logout).toHaveBeenCalledWith('refresh-token-abc');
    expect(result).toEqual({ message: 'Logged out successfully.' });
  });

  it('propagates UnauthorizedException from authService.logout', async () => {
    mockAuthService.logout.mockRejectedValue(
      new UnauthorizedException('Invalid or expired token')
    );

    await expect(
      handler.execute(new AuthLogoutCommand('bad-token'))
    ).rejects.toThrow(UnauthorizedException);
  });
});
