import { INJECTION_TOKENS as ROLE_INJECTION_TOKENS } from '@/modules/roles/domain/constants/injection-token';
import { IRoleRepository } from '@/modules/roles/domain/interfaces/role-repository.interface';
import { ReadUserDto } from '@/modules/users/application/dtos/read-user.dto';
import { INJECTION_TOKENS } from '@/modules/users/domain/constants/injection-token';
import { UserEntity } from '@/modules/users/domain/entities/user.entity';
import { IUserRepository } from '@/modules/users/domain/interfaces/user-repository.interface';
import {
  BadRequestException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AuthLoginResponseDto } from '../../dtos/auth-login-response.dto';
import { AuthService } from '../../services/auth.service';
import { AuthRegisterCommand } from './auth-register.command';

@Injectable()
@CommandHandler(AuthRegisterCommand)
export class AuthRegisterHandler
  implements ICommandHandler<AuthRegisterCommand>
{
  constructor(
    private readonly authService: AuthService,
    @Inject(ROLE_INJECTION_TOKENS.ROLE_REPOSITORY)
    private readonly roleRepository: IRoleRepository,
    @Inject(INJECTION_TOKENS.USER_REPOSITORY)
    private readonly userRepository: IUserRepository
  ) {}

  /**
   * Executes execute.
   * @param command Input parameter for execute.
   * @returns The result of execute.
   */
  async execute(command: AuthRegisterCommand): Promise<AuthLoginResponseDto> {
    const { authRegisterDto } = command;

    const emailCount = await this.userRepository.countByEmail(
      authRegisterDto.email
    );

    if (emailCount > 0) {
      throw new BadRequestException('Email already in use');
    }

    const role = await this.roleRepository.findByType(authRegisterDto.role);

    if (!role) {
      throw new BadRequestException('Role not found');
    }

    const userEntity = await UserEntity.create({
      name: authRegisterDto.name,
      email: authRegisterDto.email,
      password: authRegisterDto.password,
      roleUuid: role.uuid,
    });

    const persistedUser = await this.userRepository.create({
      name: userEntity.name,
      email: userEntity.email,
      password: userEntity.passwordHash,
      roleUuid: userEntity.roleUuid,
    });

    if (!persistedUser) {
      throw new BadRequestException('Failed to create user');
    }

    const accessToken = await this.authService.register(persistedUser);

    if (!accessToken) {
      throw new UnauthorizedException('Failed to generate access token');
    }

    return {
      accessToken,
      user: {
        uuid: persistedUser.uuid,
        name: persistedUser.name,
        email: persistedUser.email,
        role: persistedUser.roles?.type ?? null,
        roleUuid: persistedUser.roleUuid,
        createdAt: persistedUser.createdAt,
        updatedAt: persistedUser.updatedAt,
      } as ReadUserDto,
    };
  }
}
