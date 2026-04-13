import { ICommand } from '@nestjs/cqrs';

export class AuthRefreshCommand implements ICommand {
  constructor(public readonly refreshToken: string) {}
}
