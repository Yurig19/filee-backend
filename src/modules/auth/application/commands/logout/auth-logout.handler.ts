import { MessageDto } from '@/core/dtos/message.dto';
import { Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AuthService } from '../../services/auth.service';
import { AuthLogoutCommand } from './auth-logout.command';

@Injectable()
@CommandHandler(AuthLogoutCommand)
export class AuthLogoutHandler implements ICommandHandler<AuthLogoutCommand> {
  constructor(private readonly authService: AuthService) {}

  async execute(command: AuthLogoutCommand): Promise<MessageDto> {
    await this.authService.logout(command.refreshToken);
    return { message: 'Logged out successfully.' };
  }
}
