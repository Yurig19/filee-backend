import { ICommand } from '@nestjs/cqrs';

export class AuthLogoutAllCommand implements ICommand {
  constructor(public readonly refreshToken: string) {}
}
