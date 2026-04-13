import { SendEmailService } from '@/modules/email-template/application/services/send-email.service';
import { InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { AuthService } from '../../services/auth.service';
import { AuthForgotPasswordCommand } from './auth-forgot-password.command';
import { AuthForgotPasswordHandler } from './auth-forgot-password.handler';

describe('AuthForgotPasswordHandler', () => {
  const authService = {
    forgotPassword: jest.fn(),
  } as unknown as AuthService;

  const sendEmailService = {
    sendTemplateEmail: jest.fn(),
  } as unknown as SendEmailService;

  const configService = {
    get: jest.fn(),
  } as unknown as ConfigService;

  let handler: AuthForgotPasswordHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    handler = new AuthForgotPasswordHandler(
      authService,
      sendEmailService,
      configService as ConfigService<never>
    );
  });

  it('should send the forgot password template email and return success message', async () => {
    jest.mocked(authService.forgotPassword).mockResolvedValue({
      resetToken: '123e4567-e89b-12d3-a456-426614174000',
      code: '123456',
      name: 'Jane',
      email: 'jane@example.com',
    });
    jest.mocked(configService.get).mockReturnValue('https://frontend.test');
    jest
      .mocked(sendEmailService.sendTemplateEmail)
      .mockResolvedValue(undefined);

    const result = await handler.execute(
      new AuthForgotPasswordCommand('jane@example.com')
    );

    expect(sendEmailService.sendTemplateEmail).toHaveBeenCalledWith(
      'jane@example.com',
      'ForgotPassword',
      {
        name: 'Jane',
        code: '123456',
        resetLink:
          'https://frontend.test/reset-password?token=123e4567-e89b-12d3-a456-426614174000&code=123456',
      }
    );
    expect(result).toEqual({
      message: 'If the email exists, a password recovery email has been sent.',
    });
  });

  it('should return a neutral success message when the email is not registered', async () => {
    jest.mocked(authService.forgotPassword).mockResolvedValue(null);

    const result = await handler.execute(
      new AuthForgotPasswordCommand('missing@example.com')
    );

    expect(sendEmailService.sendTemplateEmail).not.toHaveBeenCalled();
    expect(result).toEqual({
      message: 'If the email exists, a password recovery email has been sent.',
    });
  });

  it('should throw InternalServerErrorException when the flow fails', async () => {
    jest
      .mocked(authService.forgotPassword)
      .mockRejectedValue(new Error('smtp failed'));

    await expect(
      handler.execute(new AuthForgotPasswordCommand('jane@example.com'))
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });
});
