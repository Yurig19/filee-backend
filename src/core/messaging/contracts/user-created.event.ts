import { RoleEnum } from '@/core/enums/role.enum';

export type UserCreatedEventPayload = {
  eventId: string;
  eventType: 'user.created.v1';
  eventVersion: number;
  occurredAt: string;
  source: 'api-gateway';
  correlationId: string;
  causationId: string | null;
  userUuid: string;
  name: string;
  email: string;
  role: RoleEnum | null;
  roleUuid: string;
  createdAt: string;
};
