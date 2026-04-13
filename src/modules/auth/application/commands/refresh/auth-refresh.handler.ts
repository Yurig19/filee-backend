import { INJECTION_TOKENS } from '@/modules/users/domain/constants/injection-token';
import { IUserRepository } from '@/modules/users/domain/interfaces/user-repository.interface';
import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AuthLoginResponseDto } from '../../dtos/auth-login-response.dto';
import { AuthService } from '../../services/auth.service';
import { AuthRefreshCommand } from './auth-refresh.command';

@Injectable()
@CommandHandler(AuthRefreshCommand)
export class AuthRefreshHandler implements ICommandHandler<AuthRefreshCommand> {
  constructor(
    private readonly authService: AuthService,
    @Inject(INJECTION_TOKENS.USER_REPOSITORY)
    private readonly userRepository: IUserRepository
  ) {}

  async execute(command: AuthRefreshCommand): Promise<AuthLoginResponseDto> {
    const { accessToken, refreshToken } = await this.authService.refresh(
      command.refreshToken
    );

    const tokenPayload = this.authService.checkToken(accessToken);
    const user = await this.userRepository.findByUuid(tokenPayload.userUuid);

    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    return {
      accessToken,
      refreshToken,
      user: {
        uuid: user.uuid,
        name: user.name ?? '',
        email: user.email ?? '',
        role: (user.roles
          ? user.roles.type
          : null) as AuthLoginResponseDto['user']['role'],
        roleUuid: user.roleUuid ?? '',
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
        deletedAt: user.deletedAt,
      },
    };
  }
}
