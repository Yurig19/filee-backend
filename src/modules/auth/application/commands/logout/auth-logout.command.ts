import { ICommand } from '@nestjs/cqrs';

export class AuthLogoutCommand implements ICommand {
  constructor(public readonly refreshToken: string) {}
}
