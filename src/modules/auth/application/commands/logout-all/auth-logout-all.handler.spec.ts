import { setupTestEnv } from '@/test/setup/test-env';
import { UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthService } from '../../services/auth.service';
import { AuthLogoutAllCommand } from './auth-logout-all.command';
import { AuthLogoutAllHandler } from './auth-logout-all.handler';

setupTestEnv();

describe('AuthLogoutAllHandler', () => {
  let handler: AuthLogoutAllHandler;
  const mockAuthService = { logoutAll: jest.fn() };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      providers: [
        AuthLogoutAllHandler,
        { provide: AuthService, useValue: mockAuthService },
      ],
    }).compile();

    handler = module.get(AuthLogoutAllHandler);
    jest.clearAllMocks();
  });

  it('calls authService.logoutAll with the refresh token and returns success message', async () => {
    mockAuthService.logoutAll.mockResolvedValue(undefined);

    const result = await handler.execute(
      new AuthLogoutAllCommand('refresh-token-xyz')
    );

    expect(mockAuthService.logoutAll).toHaveBeenCalledWith('refresh-token-xyz');
    expect(result).toEqual({
      message: 'Logged out from all devices successfully.',
    });
  });

  it('propagates UnauthorizedException from authService.logoutAll', async () => {
    mockAuthService.logoutAll.mockRejectedValue(
      new UnauthorizedException('Token not found')
    );

    await expect(
      handler.execute(new AuthLogoutAllCommand('bad-token'))
    ).rejects.toThrow(UnauthorizedException);
  });
});
