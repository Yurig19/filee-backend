import { RoleEnum } from '@/core/enums/role.enum';

export class UserCreatedDomainEvent {
  constructor(
    public readonly userUuid: string,
    public readonly name: string,
    public readonly email: string,
    public readonly role: RoleEnum | null,
    public readonly roleUuid: string,
    public readonly createdAt: string
  ) {}
}
