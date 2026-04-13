import { EnvSchema } from '@/core/config/env/env.schema';
import { RoleEnum } from '@/core/enums/role.enum';
import { INJECTION_TOKENS as ROLE_INJECTION_TOKENS } from '@/modules/roles/domain/constants/injection-token';
import { IRoleRepository } from '@/modules/roles/domain/interfaces/role-repository.interface';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { INJECTION_TOKENS } from '../../domain/constants/injection-token';
import { IUserRepository } from '../../domain/interfaces/user-repository.interface';
import { Password } from '../../domain/value-objects/password.vo';

@Injectable()
export class UserInitializer {
  constructor(
    @Inject(INJECTION_TOKENS.USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    @Inject(ROLE_INJECTION_TOKENS.ROLE_REPOSITORY)
    private readonly rolesRepository: IRoleRepository,
    private readonly configService: ConfigService<EnvSchema>
  ) {}

  /**
   * Executes run.
   * @returns The result of run.
   */
  async run(): Promise<void> {
    const adminName = this.configService.get<string>('ADMIN_NAME') ?? '';
    const adminEmail = this.configService.get<string>('ADMIN_EMAIL') ?? '';
    const adminPassword =
      this.configService.get<string>('ADMIN_PASSWORD') ?? '';

    const adminExists = await this.userRepository.countByEmail(adminEmail);

    if (!adminExists) {
      const role = await this.rolesRepository.findByType(RoleEnum.admin);
      const passwordHash = await Password.create(adminPassword);

      await this.userRepository.create({
        name: adminName,
        email: adminEmail,
        password: passwordHash.value,
        roleUuid: role?.uuid ?? '',
      });
    }
  }
}
