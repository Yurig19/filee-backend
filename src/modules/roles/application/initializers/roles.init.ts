import { existsSync, readFileSync } from 'node:fs';
import * as path from 'node:path';
import { EnvSchema } from '@/core/config/env/env.schema';
import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { INJECTION_TOKENS } from '../../domain/constants/injection-token';
import { IRoleRepository } from '../../domain/interfaces/role-repository.interface';
import { CreateRoleDto } from '../dtos/create-role.dto';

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

  /**
   * Executes run.
   * @returns The result of run.
   */
  async run() {
    if (this.nodeEnv !== 'test') {
      const filePath = path.resolve(
        process.cwd(),
        'src/modules/roles/application/initializers/init.json'
      );

      if (!existsSync(filePath)) {
        throw new BadRequestException(`File not found: ${filePath}`);
      }

      const rolesData = JSON.parse(readFileSync(filePath, 'utf-8'));

      if (rolesData && Array.isArray(rolesData)) {
        for (const role of rolesData) {
          const existingRole = await this.roleRepository.findByType(role.type);

          const roleData: CreateRoleDto = {
            name: role.name,
            type: role.type,
          };

          if (!existingRole) {
            await this.roleRepository.create(roleData);
          }
        }
      } else {
        throw new BadRequestException(
          'The roles.json file does not contain valid data.'
        );
      }
    }
  }
}
