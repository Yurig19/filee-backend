import { ApiController } from '@/core/decorators/api-controller.decorator';
import { ApiEndpoint } from '@/core/decorators/methods.decorator';
import { GetUser } from '@/core/decorators/user-decorator';
import { MessageDto } from '@/core/dtos/message.dto';
import { RoleEnum } from '@/core/enums/role.enum';
import { Body } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { Throttle } from '@nestjs/throttler';
import { ReadUserDto } from '../../users/application/dtos/read-user.dto';
import { AuthForgotPasswordCommand } from '../application/commands/forgot-password/auth-forgot-password.command';
import { AuthLoginCommand } from '../application/commands/login/auth-login.command';
import { AuthLogoutAllCommand } from '../application/commands/logout-all/auth-logout-all.command';
import { AuthLogoutCommand } from '../application/commands/logout/auth-logout.command';
import { AuthRefreshCommand } from '../application/commands/refresh/auth-refresh.command';
import { AuthRegisterCommand } from '../application/commands/register/auth-register.command';
import { AuthResetPasswordCommand } from '../application/commands/reset/auth-reset-password.command';
import { AuthLoginResponseDto } from '../application/dtos/auth-login-response.dto';
import { AuthLoginDto } from '../application/dtos/auth-login.dto';
import { AuthRegisterDto } from '../application/dtos/auth-register.dto';
import { ForgotPasswordDto } from '../application/dtos/forgot-password.dto';
import { RefreshTokenDto } from '../application/dtos/refresh-token.dto';
import { ResetPasswordDto } from '../application/dtos/reset-password.dto';

@ApiController('auth')
export class AuthController {
  constructor(private readonly commandBus: CommandBus) {}

  @ApiEndpoint({
    method: 'POST',
    bodyType: AuthLoginDto,
    responseType: AuthLoginResponseDto,
    path: '/login',
    summary: 'Login',
    description:
      'Authenticates a user and returns an access token (15 min) and a refresh token (7 days).',
    operationId: 'login',
    successDescription: 'User logged in successfully',
    isAuth: false,
  })
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  async login(
    @Body() authLoginDto: AuthLoginDto
  ): Promise<AuthLoginResponseDto> {
    return await this.commandBus.execute(new AuthLoginCommand(authLoginDto));
  }

  @ApiEndpoint({
    method: 'POST',
    bodyType: AuthRegisterDto,
    responseType: AuthLoginResponseDto,
    path: '/register',
    summary: 'Register',
    description:
      'Registers a new user and returns an access token and refresh token.',
    operationId: 'register',
    successDescription: 'User registered successfully',
    isAuth: true,
    roles: [RoleEnum.admin],
  })
  async register(
    @Body() authRegisterDto: AuthRegisterDto
  ): Promise<AuthLoginResponseDto> {
    return await this.commandBus.execute(
      new AuthRegisterCommand(authRegisterDto)
    );
  }

  @ApiEndpoint({
    method: 'POST',
    bodyType: RefreshTokenDto,
    responseType: AuthLoginResponseDto,
    path: '/refresh',
    summary: 'Refresh token',
    description:
      'Issues a new access token and rotates the refresh token. The old refresh token is immediately invalidated.',
    operationId: 'refreshToken',
    successDescription: 'Tokens refreshed successfully',
    isAuth: false,
  })
  @Throttle({ short: { limit: 10, ttl: 60000 } })
  async refresh(@Body() body: RefreshTokenDto): Promise<AuthLoginResponseDto> {
    return await this.commandBus.execute(
      new AuthRefreshCommand(body.refreshToken)
    );
  }

  @ApiEndpoint({
    method: 'POST',
    bodyType: RefreshTokenDto,
    responseType: MessageDto,
    path: '/logout',
    summary: 'Logout',
    description:
      'Revokes all refresh tokens for the user, ending all sessions.',
    operationId: 'logout',
    successDescription: 'Logged out successfully',
    isAuth: false,
  })
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  async logout(@Body() body: RefreshTokenDto): Promise<MessageDto> {
    return await this.commandBus.execute(
      new AuthLogoutCommand(body.refreshToken)
    );
  }

  @ApiEndpoint({
    method: 'POST',
    bodyType: RefreshTokenDto,
    responseType: MessageDto,
    path: '/logout-all',
    summary: 'Logout from all devices',
    description:
      'Revokes all refresh tokens for the user, ending all active sessions across all devices.',
    operationId: 'logoutAll',
    successDescription: 'Logged out from all devices successfully',
    isAuth: false,
  })
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  async logoutAll(@Body() body: RefreshTokenDto): Promise<MessageDto> {
    return await this.commandBus.execute(
      new AuthLogoutAllCommand(body.refreshToken)
    );
  }

  @ApiEndpoint({
    method: 'POST',
    bodyType: ForgotPasswordDto,
    responseType: MessageDto,
    path: '/forgot-password',
    summary: 'Forgot password',
    description: 'Sends a password recovery code to the user email.',
    operationId: 'forgotPassword',
    successDescription: 'Recovery email sent successfully',
  })
  @Throttle({ short: { limit: 2, ttl: 60000 } })
  async forgotPassword(@Body() body: ForgotPasswordDto): Promise<MessageDto> {
    return await this.commandBus.execute(
      new AuthForgotPasswordCommand(body.email)
    );
  }

  @ApiEndpoint({
    method: 'POST',
    bodyType: ResetPasswordDto,
    responseType: MessageDto,
    path: '/reset-password',
    summary: 'Reset password',
    description: 'Resets user password using a recovery code.',
    operationId: 'resetPassword',
    successDescription: 'Password reset successfully',
  })
  @Throttle({ short: { limit: 5, ttl: 60000 } })
  async resetPassword(@Body() body: ResetPasswordDto): Promise<MessageDto> {
    return await this.commandBus.execute(new AuthResetPasswordCommand(body));
  }

  @ApiEndpoint({
    method: 'GET',
    responseType: ReadUserDto,
    path: '/verify-token',
    summary: 'Verify token',
    description:
      'Checks if the provided authentication token is valid and returns user data.',
    operationId: 'checkToken',
    successDescription: 'Token is valid',
    isAuth: true,
  })
  async verifyToken(@GetUser() user: ReadUserDto): Promise<ReadUserDto> {
    return user;
  }
}
