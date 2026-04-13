import { existsSync, readFileSync } from 'fs';
import * as path from 'path';
import {
  BadRequestException,
  Inject,
  Injectable,
  Logger,
} from '@nestjs/common';
import { INJECTION_TOKENS } from '../../domain/constants/injection-token';
import { IEmailTemplateRepository } from '../../domain/interfaces/email-template-repository.interface';
import { CreateEmailTemplateDto } from '../dtos/create-template-email.dto';

@Injectable()
export class EmailTemplateInitializer {
  private readonly logger = new Logger(EmailTemplateInitializer.name);

  constructor(
    @Inject(INJECTION_TOKENS.EMAIL_TEMPLATE_REPOSITORY)
    private readonly emailTemplateRepository: IEmailTemplateRepository
  ) {}

  /**
   * Executes run.
   * @returns The result of run.
   */
  async run(): Promise<void> {
    const filePath = path.resolve(
      process.cwd(),
      'src/modules/email-template/application/initializers/init.json'
    );

    if (!existsSync(filePath)) {
      throw new BadRequestException(`File not found: ${filePath}`);
    }

    const templatesData = JSON.parse(readFileSync(filePath, 'utf-8'));

    if (templatesData && Array.isArray(templatesData)) {
      for (const template of templatesData) {
        const existingTemplate =
          await this.emailTemplateRepository.findUniqueByName(template.name);

        const templateData: CreateEmailTemplateDto = {
          name: template.name,
          subject: template.subject,
          bodyHtml: template.bodyHtml,
          bodyText: template.bodyText,
          variables: template.variables,
          category: template.category,
          description: template.description,
          isActive: template.isActive ?? true,
          version: template.version ?? 1,
        };

        if (!existingTemplate) {
          await this.emailTemplateRepository.create(templateData);
          this.logger.log(`Email template created: ${template.name}`);
        } else {
          this.logger.log(`Email template already exists: ${template.name}`);
        }
      }

      this.logger.log('🚀 Email templates initialized successfully.');
    } else {
      throw new BadRequestException(
        'The init.json file does not contain valid template data.'
      );
    }
  }
}
