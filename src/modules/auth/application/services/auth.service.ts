import {
  JWT_AUDIENCE,
  JWT_ISSUER,
} from '@/core/security/constants/jwt.constants';
import {
  generateCode,
  hashCode,
  verifyCode,
} from '@/core/security/helpers/code.helper';
import { checkPassword } from '@/core/security/helpers/password.helper';
import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { INJECTION_TOKENS as PASSWORD_RESET_INJECTION_TOKENS } from '@/modules/auth/domain/constants/injection-token';
import { IRefreshTokenRepository } from '@/modules/auth/domain/interfaces/refresh-token-repository.interface';
import { INJECTION_TOKENS as USER_INJECTION_TOKENS } from '@/modules/users/domain/constants/injection-token';
import { IUserRepository } from '@/modules/users/domain/interfaces/user-repository.interface';
import { Password } from '@/modules/users/domain/value-objects/password.vo';
import { Role, User } from 'generated/prisma/client';
import { IPasswordResetRepository } from '../../domain/interfaces/password-reset-repository.interface';
import { VerifyTokenDto } from '../dtos/verify-token.dto';

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private audience = JWT_AUDIENCE;
  private issuer = JWT_ISSUER;

  constructor(
    private readonly jwtService: JwtService,
    @Inject(USER_INJECTION_TOKENS.USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(PASSWORD_RESET_INJECTION_TOKENS.PASSWORD_RESET_REPOSITORY)
    private readonly passwordResetRepository: IPasswordResetRepository,
    @Inject(PASSWORD_RESET_INJECTION_TOKENS.REFRESH_TOKEN_REPOSITORY)
    private readonly refreshTokenRepository: IRefreshTokenRepository
  ) {}

  private generateAccessToken(user: User & { roles: Role | null }): string {
    try {
      return this.jwtService.sign(
        {
          userUuid: user.uuid,
          name: user.name,
          email: user.email,
          role: user.roles ? user.roles.type : null,
        },
        {
          subject: user.uuid,
          expiresIn: '15m',
          issuer: this.issuer,
          audience: this.audience,
        }
      );
    } catch (error) {
      this.logger.error('Failed to generate access token', error);
      throw new UnauthorizedException(
        'Failed to generate authentication token.'
      );
    }
  }

  private async generateRefreshToken(userUuid: string): Promise<string> {
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days
    const record = await this.refreshTokenRepository.create({
      userUuid,
      expiresAt,
    });
    return record.uuid;
  }

  checkToken(token: string): VerifyTokenDto {
    try {
      return this.jwtService.verify(token, {
        issuer: this.issuer,
        audience: this.audience,
      });
    } catch (error) {
      this.logger.error('Failed to verify token', error);
      throw new UnauthorizedException('Invalid or expired token.');
    }
  }

  isValidToken(token: string): boolean {
    try {
      this.checkToken(token);
      return true;
    } catch {
      return false;
    }
  }

  async login(email: string, password: string): Promise<AuthTokens> {
    const user = await this.userRepository.findByEmailForAuth(email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    if (user.lockedUntil && user.lockedUntil > new Date()) {
      const minutes = Math.ceil(
        (user.lockedUntil.getTime() - Date.now()) / 60000
      );
      throw new UnauthorizedException(
        `Account temporarily locked. Try again in ${minutes} minute(s).`
      );
    }

    const isValidPassword = await checkPassword(password, user.password ?? '');

    if (!isValidPassword) {
      await this.userRepository.incrementLoginAttempts(user.uuid);
      throw new UnauthorizedException('Invalid email or password.');
    }

    await this.userRepository.resetLoginAttempts(user.uuid);

    const accessToken = this.generateAccessToken(user);
    const refreshToken = await this.generateRefreshToken(user.uuid);

    return { accessToken, refreshToken };
  }

  async register(user: User & { roles: Role | null }): Promise<AuthTokens> {
    const accessToken = this.generateAccessToken(user);
    const refreshToken = await this.generateRefreshToken(user.uuid);
    return { accessToken, refreshToken };
  }

  async refresh(refreshTokenUuid: string): Promise<AuthTokens> {
    const record =
      await this.refreshTokenRepository.findValidByUuid(refreshTokenUuid);

    if (!record) {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }

    // Rotate: invalidate used token
    await this.refreshTokenRepository.markAsUsed(record.uuid);

    const user = await this.userRepository.findByUuid(record.userUuid);

    if (!user) {
      throw new UnauthorizedException('User not found.');
    }

    const accessToken = this.generateAccessToken(
      user as User & { roles: Role | null }
    );
    const refreshToken = await this.generateRefreshToken(user.uuid);

    return { accessToken, refreshToken };
  }

  async logout(refreshTokenUuid: string): Promise<void> {
    const record =
      await this.refreshTokenRepository.findValidByUuid(refreshTokenUuid);

    // If the token is already expired/used/revoked, logout is a no-op.
    if (!record) return;

    await this.refreshTokenRepository.revokeByUuid(record.uuid);
  }

  async logoutAll(refreshTokenUuid: string): Promise<void> {
    const record =
      await this.refreshTokenRepository.findValidByUuid(refreshTokenUuid);

    if (!record) return;

    await this.refreshTokenRepository.revokeAllForUser(record.userUuid);
  }

  async forgotPassword(email: string): Promise<{
    resetToken: string;
    code: string;
    name: string;
    email: string;
  } | null> {
    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      return null;
    }

    const code = generateCode(6);
    const codeHash = hashCode(code);

    await this.passwordResetRepository.invalidateActiveResetsForUser(user.uuid);
    const reset = await this.passwordResetRepository.create({
      userUuid: user.uuid,
      codeHash,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    return {
      resetToken: reset.uuid,
      code,
      name: user.name || 'User',
      email: user.email ?? '',
    };
  }

  async resetPassword(
    resetToken: string,
    code: string,
    newPassword: string
  ): Promise<{ message: string }> {
    const reset =
      await this.passwordResetRepository.findValidResetByUuid(resetToken);

    if (!reset) {
      throw new NotFoundException('Invalid or expired reset code.');
    }

    if (reset.attempts >= 5) {
      await this.passwordResetRepository.markAsUsed(reset.uuid);
      throw new UnauthorizedException(
        'Maximum attempts reached. Please request a new reset code.'
      );
    }

    if (!verifyCode(code, reset.codeHash)) {
      const updatedReset = await this.passwordResetRepository.incrementAttempts(
        reset.uuid
      );

      if (updatedReset.attempts >= 5) {
        await this.passwordResetRepository.markAsUsed(reset.uuid);
        throw new UnauthorizedException(
          'Maximum attempts reached. Please request a new reset code.'
        );
      }

      throw new UnauthorizedException('Invalid or expired reset code.');
    }

    const validatedPassword = await Password.create(newPassword);
    const encryptedPassword = validatedPassword.value;

    await this.passwordResetRepository.updateUserPasswordAndMarkResetUsed(
      reset.userUuid,
      encryptedPassword,
      reset.uuid
    );

    return { message: 'Password successfully reset.' };
  }
}
