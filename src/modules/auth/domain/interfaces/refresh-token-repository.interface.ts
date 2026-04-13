import { RefreshToken } from 'generated/prisma/client';

export interface IRefreshTokenRepository {
  create(data: { userUuid: string; expiresAt: Date }): Promise<RefreshToken>;

  findValidByUuid(uuid: string): Promise<RefreshToken | null>;

  markAsUsed(uuid: string): Promise<void>;

  revokeByUuid(uuid: string): Promise<void>;

  revokeAllForUser(userUuid: string): Promise<void>;
}
