import { prisma } from '@/core/lib/prisma';
import { Injectable } from '@nestjs/common';
import { RefreshToken } from 'generated/prisma/client';
import { IRefreshTokenRepository } from '../../domain/interfaces/refresh-token-repository.interface';

@Injectable()
export class RefreshTokenRepository implements IRefreshTokenRepository {
  async create(data: {
    userUuid: string;
    expiresAt: Date;
  }): Promise<RefreshToken> {
    return prisma.refreshToken.create({ data });
  }

  async findValidByUuid(uuid: string): Promise<RefreshToken | null> {
    return prisma.refreshToken.findFirst({
      where: {
        uuid,
        usedAt: null,
        revokedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
  }

  async markAsUsed(uuid: string): Promise<void> {
    await prisma.refreshToken.update({
      where: { uuid },
      data: { usedAt: new Date() },
    });
  }

  async revokeByUuid(uuid: string): Promise<void> {
    await prisma.refreshToken.update({
      where: { uuid },
      data: { revokedAt: new Date() },
    });
  }

  async revokeAllForUser(userUuid: string): Promise<void> {
    await prisma.refreshToken.updateMany({
      where: { userUuid, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
}
