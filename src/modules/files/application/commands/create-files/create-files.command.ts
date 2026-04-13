import { ReadUserAuthDto } from '@/modules/users/application/dtos/read-user-auth.dto';
import { ICommand } from '@nestjs/cqrs';

export class CreateFilesCommand implements ICommand {
  constructor(
    public readonly userData: ReadUserAuthDto,
    public readonly files: Express.Multer.File[],
    public readonly isPrivate?: boolean
  ) {}
}
