import { PasswordReset, User } from 'generated/prisma/client';

/**
 * Defines the PasswordResetWithUser type.
 */
export type PasswordResetWithUser = PasswordReset & { user: User };

/**
 * Represents the IPasswordResetRepository contract.
 */
export interface IPasswordResetRepository {
  /**
   * Creates a new password reset record
   */
  create(data: {
    userUuid: string;
    codeHash: string;
    expiresAt: Date;
  }): Promise<PasswordReset>;

  /**
   * Finds all valid (unused and not expired) password reset records
   */
  findValidResets(): Promise<PasswordResetWithUser[]>;

  findValidResetByUuid(uuid: string): Promise<PasswordResetWithUser | null>;

  invalidateActiveResetsForUser(userUuid: string): Promise<void>;

  /**
   * Increments the attempt counter for a password reset
   */
  incrementAttempts(uuid: string): Promise<PasswordReset>;

  /**
   * Marks a password reset as used
   */
  markAsUsed(uuid: string): Promise<PasswordReset>;

  /**
   * Updates user password and marks the reset as used in a transaction
   */
  updateUserPasswordAndMarkResetUsed(
    userUuid: string,
    newPassword: string,
    resetUuid: string
  ): Promise<void>;
}
