import { ReadUserDto } from '@/modules/users/application/dtos/read-user.dto';
import { INJECTION_TOKENS } from '@/modules/users/domain/constants/injection-token';
import { IUserRepository } from '@/modules/users/domain/interfaces/user-repository.interface';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AuthLoginResponseDto } from '../../dtos/auth-login-response.dto';
import { AuthService } from '../../services/auth.service';
import { AuthLoginCommand } from './auth-login.command';

@Injectable()
@CommandHandler(AuthLoginCommand)
export class AuthLoginHandler implements ICommandHandler<AuthLoginCommand> {
  constructor(
    private readonly authService: AuthService,
    @Inject(INJECTION_TOKENS.USER_REPOSITORY)
    private readonly userRepository: IUserRepository
  ) {}

  /**
   * Handles the authentication login command by validating credentials and generating a token.
   * @param command Auth login command containing email and password
   * @returns Authentication response with access token and user data
   */
  async execute(command: AuthLoginCommand): Promise<AuthLoginResponseDto> {
    const { authLoginDto } = command;
    const { email, password } = authLoginDto;

    const { accessToken, refreshToken } = await this.authService.login(
      email,
      password
    );

    const user = await this.userRepository.findByEmail(email);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    return <AuthLoginResponseDto>{
      accessToken,
      refreshToken,
      user: <ReadUserDto>{
        uuid: user.uuid,
        name: user.name,
        email: user.email,
        role: user.roles ? user.roles.type : null,
        roleUuid: user.roleUuid,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        deletedAt: user.deletedAt,
      },
    };
  }
}
