import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const jwtService = {
    sign: jest.fn(),
    verify: jest.fn(),
  } as unknown as JwtService;

  const userRepository = {
    findByEmailForAuth: jest.fn(),
    findByEmail: jest.fn(),
  };

  const passwordResetRepository = {
    create: jest.fn(),
    findValidResetByUuid: jest.fn(),
    incrementAttempts: jest.fn(),
    markAsUsed: jest.fn(),
    updateUserPasswordAndMarkResetUsed: jest.fn(),
    invalidateActiveResetsForUser: jest.fn(),
  };

  const refreshTokenRepository = {
    create: jest.fn(),
    findValidByUuid: jest.fn(),
    markAsUsed: jest.fn(),
    revokeAllForUser: jest.fn(),
  };

  let service: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new AuthService(
      jwtService,
      userRepository as never,
      passwordResetRepository as never,
      refreshTokenRepository as never
    );
  });

  it('should increment attempts when code is invalid', async () => {
    jest
      .mocked(passwordResetRepository.findValidResetByUuid)
      .mockResolvedValue({
        uuid: 'reset-1',
        codeHash:
          'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        attempts: 0,
        userUuid: 'user-1',
      });
    jest.mocked(passwordResetRepository.incrementAttempts).mockResolvedValue({
      attempts: 1,
    });

    await expect(
      service.resetPassword('reset-1', '123456', 'Password@123')
    ).rejects.toBeInstanceOf(UnauthorizedException);

    expect(passwordResetRepository.incrementAttempts).toHaveBeenCalledWith(
      'reset-1'
    );
    expect(
      passwordResetRepository.updateUserPasswordAndMarkResetUsed
    ).not.toHaveBeenCalled();
  });

  it('should invalidate the reset after the maximum number of attempts', async () => {
    jest
      .mocked(passwordResetRepository.findValidResetByUuid)
      .mockResolvedValue({
        uuid: 'reset-1',
        codeHash:
          'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
        attempts: 4,
        userUuid: 'user-1',
      });
    jest.mocked(passwordResetRepository.incrementAttempts).mockResolvedValue({
      attempts: 5,
    });
    jest.mocked(passwordResetRepository.markAsUsed).mockResolvedValue({});

    await expect(
      service.resetPassword('reset-1', '123456', 'Password@123')
    ).rejects.toThrow(
      'Maximum attempts reached. Please request a new reset code.'
    );

    expect(passwordResetRepository.markAsUsed).toHaveBeenCalledWith('reset-1');
  });
});
