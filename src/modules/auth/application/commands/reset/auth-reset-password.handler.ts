import {
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AuthService } from '../../services/auth.service';
import { AuthResetPasswordCommand } from './auth-reset-password.command';

@CommandHandler(AuthResetPasswordCommand)
export class AuthResetPasswordHandler
  implements ICommandHandler<AuthResetPasswordCommand>
{
  constructor(private readonly authService: AuthService) {}

  /**
   * Executes execute.
   * @param command Input parameter for execute.
   * @returns The result of execute.
   */
  async execute(
    command: AuthResetPasswordCommand
  ): Promise<{ message: string }> {
    const { code, newPassword } = command.body;

    return await this.authService.resetPassword(code, newPassword);
  }
}
