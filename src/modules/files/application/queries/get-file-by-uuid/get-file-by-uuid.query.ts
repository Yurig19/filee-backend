import { IQuery } from '@nestjs/cqrs';

export class GetFileByUuidQuery implements IQuery {
  constructor(
    public readonly uuid: string,
    public readonly requesterUuid: string,
    public readonly requesterRole: string
  ) {}
}
