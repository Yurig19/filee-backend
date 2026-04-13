import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { EmailTemplateInitializer } from './application/initializers/email-template.init';
import { SendEmailService } from './application/services/send-email.service';
import { INJECTION_TOKENS } from './domain/constants/injection-token';
import { TemplateEmailController } from './http/template-email.controller';
import { EmailTemplateRepository } from './infrastructure/repositories/email-template.repository';

@Module({
  imports: [CqrsModule],
  controllers: [TemplateEmailController],
  providers: [
    {
      provide: INJECTION_TOKENS.EMAIL_TEMPLATE_REPOSITORY,
      useClass: EmailTemplateRepository,
    },
    SendEmailService,
    EmailTemplateInitializer,
  ],
  exports: [
    SendEmailService,
    EmailTemplateInitializer,
    INJECTION_TOKENS.EMAIL_TEMPLATE_REPOSITORY,
  ],
})
export class EmailTemplateModule {}
