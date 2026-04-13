import { ICommand } from '@nestjs/cqrs';

export class DeleteFileCommand implements ICommand {
  constructor(
    public readonly uuid: string,
    public readonly requesterUuid: string,
    public readonly requesterRole: string
  ) {}
}
