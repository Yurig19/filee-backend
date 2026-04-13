import { EnvSchema } from '@/core/config/env/env.schema';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { INJECTION_TOKENS } from '../../domain/constants/injection-token';
import { IRoleRepository } from '../../domain/interfaces/role-repository.interface';
import { CreateRoleDto } from '../dtos/create-role.dto';

type RoleSeed = CreateRoleDto;

const ROLES_SEED: RoleSeed[] = [
  { name: 'super_admin', type: 'SUPER_ADMIN' },
  { name: 'admin', type: 'ADMIN' },
  { name: 'manager', type: 'MANAGER' },
  { name: 'employee', type: 'EMPLOYEE' },
  { name: 'user', type: 'USER' },
  { name: 'guest', type: 'GUEST' },
];

@Injectable()
export class RolesInitializer {
  constructor(
    @Inject(INJECTION_TOKENS.ROLE_REPOSITORY)
    private readonly roleRepository: IRoleRepository,
    private readonly configService: ConfigService<EnvSchema>
  ) {}

  private get nodeEnv(): string {
    return this.configService.get<string>('NODE_ENV') ?? '';
  }

  async run() {
    if (this.nodeEnv === 'test') return;

    if (!ROLES_SEED.length) {
      throw new BadRequestException(
        'The roles.json file does not contain valid data.'
      );
    }

    for (const role of ROLES_SEED) {
      const existingRole = await this.roleRepository.findByType(role.type);
      if (!existingRole) {
        await this.roleRepository.create({ name: role.name, type: role.type });
      }
    }
  }
}
