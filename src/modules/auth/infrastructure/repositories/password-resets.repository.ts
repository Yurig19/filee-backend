import { prisma } from '@/core/lib/prisma';
import { Injectable } from '@nestjs/common';
import { PasswordReset } from 'generated/prisma/client';
import {
  IPasswordResetRepository,
  PasswordResetWithUser,
} from '../../domain/interfaces/password-reset-repository.interface';

@Injectable()
export class PasswordResetRepository implements IPasswordResetRepository {
  /**
   * Executes create.
   * @param data Input parameter for create.
   * @returns The result of create.
   */
  async create(data: {
    userUuid: string;
    codeHash: string;
    expiresAt: Date;
  }): Promise<PasswordReset> {
    return prisma.passwordReset.create({
      data,
    });
  }

  /**
   * Executes findValidResets.
   * @returns The result of findValidResets.
   */
  async findValidResets(): Promise<PasswordResetWithUser[]> {
    return prisma.passwordReset.findMany({
      where: {
        usedAt: null,
        expiresAt: { gt: new Date() },
      },
      include: { user: true },
    });
  }

  /**
   * Executes incrementAttempts.
   * @param uuid Input parameter for incrementAttempts.
   * @returns The result of incrementAttempts.
   */
  async incrementAttempts(uuid: string): Promise<PasswordReset> {
    return prisma.passwordReset.update({
      where: { uuid },
      data: {
        attempts: { increment: 1 },
      },
    });
  }

  /**
   * Executes markAsUsed.
   * @param uuid Input parameter for markAsUsed.
   * @returns The result of markAsUsed.
   */
  async markAsUsed(uuid: string): Promise<PasswordReset> {
    return prisma.passwordReset.update({
      where: { uuid },
      data: { usedAt: new Date() },
    });
  }

  /**
   * Executes updateUserPasswordAndMarkResetUsed.
   * @param userUuid Input parameter for updateUserPasswordAndMarkResetUsed.
   * @param newPassword Input parameter for updateUserPasswordAndMarkResetUsed.
   * @param resetUuid Input parameter for updateUserPasswordAndMarkResetUsed.
   * @returns The result of updateUserPasswordAndMarkResetUsed.
   */
  async updateUserPasswordAndMarkResetUsed(
    userUuid: string,
    newPassword: string,
    resetUuid: string
  ): Promise<void> {
    await prisma.$transaction([
      prisma.user.update({
        where: { uuid: userUuid },
        data: { password: newPassword },
      }),
      prisma.passwordReset.update({
        where: { uuid: resetUuid },
        data: { usedAt: new Date() },
      }),
    ]);
  }
}
