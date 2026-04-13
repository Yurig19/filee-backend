import { EnvSchema } from '@/core/config/env/env.schema';
import { SendEmailService } from '@/modules/email-template/application/services/send-email.service';
import { InternalServerErrorException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AuthService } from '../../services/auth.service';
import { AuthForgotPasswordCommand } from './auth-forgot-password.command';

@CommandHandler(AuthForgotPasswordCommand)
export class AuthForgotPasswordHandler
  implements ICommandHandler<AuthForgotPasswordCommand>
{
  private readonly logger = new Logger(AuthForgotPasswordHandler.name);

  constructor(
    private readonly authService: AuthService,
    private readonly sendEmailService: SendEmailService,
    private readonly configService: ConfigService<EnvSchema>
  ) {}

  /**
   * Executes execute.
   * @param command Input parameter for execute.
   * @returns The result of execute.
   */
  async execute(
    command: AuthForgotPasswordCommand
  ): Promise<{ message: string }> {
    try {
      const { email } = command;
      const recoveryData = await this.authService.forgotPassword(email);

      if (recoveryData) {
        const frontendUrl = this.configService.get<string>('FRONTEND_URL');

        await this.sendEmailService.sendTemplateEmail(email, 'ForgotPassword', {
          name: recoveryData.name,
          code: recoveryData.code,
          resetLink: `${frontendUrl}/reset-password?token=${recoveryData.resetToken}&code=${recoveryData.code}`,
        });
      }

      return {
        message:
          'If the email exists, a password recovery email has been sent.',
      };
    } catch (error) {
      this.logger.error('Failed to send password recovery email', error.stack);
      throw new InternalServerErrorException(
        'Failed to send password recovery email.'
      );
    }
  }
}
