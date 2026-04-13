import { NotFoundException } from '@nestjs/common';
import { AuthService } from '../../services/auth.service';
import { AuthResetPasswordCommand } from './auth-reset-password.command';
import { AuthResetPasswordHandler } from './auth-reset-password.handler';

describe('AuthResetPasswordHandler', () => {
  const authService = {
    resetPassword: jest.fn(),
  } as unknown as AuthService;

  let handler: AuthResetPasswordHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    handler = new AuthResetPasswordHandler(authService);
  });

  it('should delegate the password reset to AuthService', async () => {
    jest.mocked(authService.resetPassword).mockResolvedValue({
      message: 'Password successfully reset.',
    });

    const result = await handler.execute(
      new AuthResetPasswordCommand({
        code: '123456',
        newPassword: 'Password@123',
      })
    );

    expect(authService.resetPassword).toHaveBeenCalledWith(
      '123456',
      'Password@123'
    );
    expect(result).toEqual({ message: 'Password successfully reset.' });
  });

  it('should propagate errors from AuthService', async () => {
    jest
      .mocked(authService.resetPassword)
      .mockRejectedValue(new NotFoundException('Invalid or expired reset code.'));

    await expect(
      handler.execute(
        new AuthResetPasswordCommand({
          code: '000000',
          newPassword: 'Password@123',
        })
      )
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
