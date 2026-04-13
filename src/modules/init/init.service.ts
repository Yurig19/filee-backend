import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { EmailTemplateInitializer } from '../email-template/application/initializers/email-template.init';
import { RolesInitializer } from '../roles/application/initializers/roles.init';
import { UserInitializer } from '../users/application/initializers/user.init';

@Injectable()
export class InitService implements OnModuleInit {
  private readonly logger = new Logger(InitService.name);

  constructor(
    private readonly rolesInitializer: RolesInitializer,
    private readonly userInitializer: UserInitializer,
    private readonly emailTemplateInitializer: EmailTemplateInitializer
  ) {}

  /**
   * Executes onModuleInit.
   * @returns The result of onModuleInit.
   */
  async onModuleInit() {
    this.logger.log('Running application initializations...');
    await this.init();
    this.logger.log('Initialization completed.');
  }

  /**
   * Executes init.
   * @returns The result of init.
   */
  private async init() {
    await this.rolesInitializer.run();
    await this.userInitializer.run();
    await this.emailTemplateInitializer.run();
  }
}
