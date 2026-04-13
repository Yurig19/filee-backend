import {
  generateCode,
  hashCode,
  verifyCode,
} from '@/core/security/helpers/code.helper';
import {
  checkPassword,
  generateHashPassword,
} from '@/core/security/helpers/password.helper';
import {
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import { INJECTION_TOKENS as PASSWORD_RESET_INJECTION_TOKENS } from '@/modules/auth/domain/constants/injection-token';
import { INJECTION_TOKENS as USER_INJECTION_TOKENS } from '@/modules/users/domain/constants/injection-token';
import { IUserRepository } from '@/modules/users/domain/interfaces/user-repository.interface';
import { Role, User } from 'generated/prisma/client';
import { IPasswordResetRepository } from '../../domain/interfaces/password-reset-repository.interface';
import { VerifyTokenDto } from '../dtos/verify-token.dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);
  private audience = 'users';
  private issuer = 'login';

  constructor(
    private readonly jwtService: JwtService,
    @Inject(USER_INJECTION_TOKENS.USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(PASSWORD_RESET_INJECTION_TOKENS.PASSWORD_RESET_REPOSITORY)
    private readonly passwordResetRepository: IPasswordResetRepository
  ) {}

  /**
   * Executes generateToken.
   * @param user Input parameter for generateToken.
   * @returns The result of generateToken.
   */
  private generateToken(user: User & { roles: Role }): string {
    try {
      return this.jwtService.sign(
        {
          userUuid: user.uuid,
          name: user.name,
          email: user.email,
          role: user.roles?.type,
        },
        {
          subject: user.uuid,
          expiresIn: '3 days',
          issuer: this.audience,
          audience: this.issuer,
        }
      );
    } catch (error) {
      this.logger.error('Failed to generate token', error);
      throw new UnauthorizedException(
        'Failed to generate authentication token.'
      );
    }
  }

  /**
   * Executes checkToken.
   * @param token Input parameter for checkToken.
   * @returns The result of checkToken.
   */
  checkToken(token: string): VerifyTokenDto {
    try {
      return this.jwtService.verify(token, {
        issuer: this.audience,
        audience: this.issuer,
      });
    } catch (error) {
      this.logger.error('Failed to verify token', error);
      throw new UnauthorizedException('Invalid or expired token.');
    }
  }

  /**
   * Executes isValidToken.
   * @param token Input parameter for isValidToken.
   * @returns The result of isValidToken.
   */
  isValidToken(token: string): boolean {
    try {
      this.checkToken(token);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Executes login.
   * @param email Input parameter for login.
   * @param password Input parameter for login.
   * @returns The result of login.
   */
  async login(email: string, password: string): Promise<string> {
    const user = await this.userRepository.findByEmailForAuth(email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const isValidPassword = await checkPassword(password, user.password);

    if (!isValidPassword) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    return this.generateToken(user);
  }

  /**
   * Executes register.
   * @param user Input parameter for register.
   * @returns The result of register.
   */
  async register(user: User & { roles: Role }): Promise<string> {
    return this.generateToken(user);
  }

  /**
   * Executes forgotPassword.
   * @param email Input parameter for forgotPassword.
   * @returns The result of forgotPassword.
   */
  async forgotPassword(email: string): Promise<{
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

    await this.passwordResetRepository.create({
      userUuid: user.uuid,
      codeHash,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
    });

    return {
      code,
      name: user.name || 'User',
      email: user.email,
    };
  }

  /**
   * Executes resetPassword.
   * @param code Input parameter for resetPassword.
   * @param newPassword Input parameter for resetPassword.
   * @returns The result of resetPassword.
   */
  async resetPassword(
    code: string,
    newPassword: string
  ): Promise<{ message: string }> {
    const resets = await this.passwordResetRepository.findValidResets();

    const reset = resets.find((r) => verifyCode(code, r.codeHash));

    if (!reset) {
      throw new NotFoundException('Invalid or expired reset code.');
    }

    if (reset.attempts >= 5) {
      await this.passwordResetRepository.markAsUsed(reset.uuid);

      throw new UnauthorizedException(
        'Maximum attempts reached. Please request a new reset code.'
      );
    }

    const encryptedPassword = await generateHashPassword(newPassword);

    await this.passwordResetRepository.updateUserPasswordAndMarkResetUsed(
      reset.userUuid,
      encryptedPassword,
      reset.uuid
    );

    return { message: 'Password successfully reset.' };
  }
}
