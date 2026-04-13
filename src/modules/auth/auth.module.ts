import { JwtStrategy } from '@/core/strategies/jwt.strategy';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { EmailTemplateModule } from '../email-template/email-template.module';
import { RolesModule } from '../roles/roles.module';
import { UserModule } from '../users/users.module';
import { AuthForgotPasswordHandler } from './application/commands/forgot-password/auth-forgot-password.handler';
import { AuthLoginHandler } from './application/commands/login/auth-login.handler';
import { AuthLogoutAllHandler } from './application/commands/logout-all/auth-logout-all.handler';
import { AuthLogoutHandler } from './application/commands/logout/auth-logout.handler';
import { AuthRefreshHandler } from './application/commands/refresh/auth-refresh.handler';
import { AuthRegisterHandler } from './application/commands/register/auth-register.handler';
import { AuthResetPasswordHandler } from './application/commands/reset/auth-reset-password.handler';
import { AuthService } from './application/services/auth.service';
import { INJECTION_TOKENS } from './domain/constants/injection-token';
import { AuthController } from './http/auth.controller';
import { PasswordResetRepository } from './infrastructure/repositories/password-resets.repository';
import { RefreshTokenRepository } from './infrastructure/repositories/refresh-token.repository';

const commandHandlers = [
  AuthLoginHandler,
  AuthRegisterHandler,
  AuthForgotPasswordHandler,
  AuthResetPasswordHandler,
  AuthRefreshHandler,
  AuthLogoutHandler,
  AuthLogoutAllHandler,
];

@Module({
  imports: [
    CqrsModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.getOrThrow<string>('JWT_SECRET'),
        signOptions: { expiresIn: '15m' },
      }),
      inject: [ConfigService],
    }),
    ConfigModule.forRoot(),
    RolesModule,
    UserModule,
    EmailTemplateModule,
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtStrategy,
    {
      provide: INJECTION_TOKENS.PASSWORD_RESET_REPOSITORY,
      useClass: PasswordResetRepository,
    },
    {
      provide: INJECTION_TOKENS.REFRESH_TOKEN_REPOSITORY,
      useClass: RefreshTokenRepository,
    },
    ...commandHandlers,
  ],
  exports: [
    AuthService,
    JwtModule,
    JwtStrategy,
    INJECTION_TOKENS.PASSWORD_RESET_REPOSITORY,
    INJECTION_TOKENS.REFRESH_TOKEN_REPOSITORY,
  ],
})
export class AuthModule {}
