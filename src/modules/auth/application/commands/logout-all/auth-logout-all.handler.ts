import { MessageDto } from '@/core/dtos/message.dto';
import { Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AuthService } from '../../services/auth.service';
import { AuthLogoutAllCommand } from './auth-logout-all.command';

@Injectable()
@CommandHandler(AuthLogoutAllCommand)
export class AuthLogoutAllHandler
  implements ICommandHandler<AuthLogoutAllCommand>
{
  constructor(private readonly authService: AuthService) {}

  async execute(command: AuthLogoutAllCommand): Promise<MessageDto> {
    await this.authService.logoutAll(command.refreshToken);
    return { message: 'Logged out from all devices successfully.' };
  }
}
