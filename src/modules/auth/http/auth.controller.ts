import { ApiController } from '@/core/decorators/api-controller.decorator';
import { ApiEndpoint } from '@/core/decorators/methods.decorator';
import { GetUser } from '@/core/decorators/user-decorator';
import { MessageDto } from '@/core/dtos/message.dto';
import { RoleEnum } from '@/core/enums/role.enum';
import { Body } from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { ReadUserDto } from '../../users/application/dtos/read-user.dto';
import { AuthForgotPasswordCommand } from '../application/commands/forgot-password/auth-forgot-password.command';
import { CreateUserCommand } from '../application/commands/login/auth-login.command';
import { AuthRegisterCommand } from '../application/commands/register/auth-register.command';
import { AuthResetPasswordCommand } from '../application/commands/reset/auth-reset-password.command';
import { AuthLoginResponseDto } from '../application/dtos/auth-login-response.dto';
import { AuthLoginDto } from '../application/dtos/auth-login.dto';
import { AuthRegisterDto } from '../application/dtos/auth-register.dto';
import { ForgotPasswordDto } from '../application/dtos/forgot-password.dto';
import { ResetPasswordDto } from '../application/dtos/reset-password.dto';

@ApiController('auth')
export class AuthController {
  constructor(private readonly commandBus: CommandBus) {}

  /**
   * Executes login.
   * @param authLoginDto Input parameter for login.
   * @returns The result of login.
   */
  @ApiEndpoint({
    method: 'POST',
    bodyType: AuthLoginDto,
    responseType: AuthLoginResponseDto,
    path: '/login',
    summary: 'Login',
    description:
      'Authenticates a user and returns an access token if credentials are valid.',
    operationId: 'login',
    successDescription: 'User logged in successfully',
    isAuth: false,
  })
  async login(
    @Body() authLoginDto: AuthLoginDto
  ): Promise<AuthLoginResponseDto> {
    return await this.commandBus.execute(new CreateUserCommand(authLoginDto));
  }

  /**
   * Executes register.
   * @param authRegisterDto Input parameter for register.
   * @returns The result of register.
   */
  @ApiEndpoint({
    method: 'POST',
    bodyType: AuthRegisterDto,
    responseType: AuthLoginResponseDto,
    path: '/register',
    summary: 'Register',
    description:
      'Registers a new user and returns an access token upon successful registration.',
    operationId: 'register',
    successDescription: 'User registered in successfully',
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

  /**
   * Executes forgotPassword.
   * @param body Input parameter for forgotPassword.
   * @returns The result of forgotPassword.
   */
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
  async forgotPassword(@Body() body: ForgotPasswordDto): Promise<MessageDto> {
    return await this.commandBus.execute(
      new AuthForgotPasswordCommand(body.email)
    );
  }

  /**
   * Executes resetPassword.
   * @param body Input parameter for resetPassword.
   * @returns The result of resetPassword.
   */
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
  async resetPassword(@Body() body: ResetPasswordDto): Promise<MessageDto> {
    return await this.commandBus.execute(new AuthResetPasswordCommand(body));
  }

  /**
   * Executes verifyToken.
   * @param user Input parameter for verifyToken.
   * @returns The result of verifyToken.
   */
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
