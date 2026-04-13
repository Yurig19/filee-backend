import { EnvSchema } from '@/core/config/env/env.schema';
import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { INJECTION_TOKENS } from '../../domain/constants/injection-token';
import { IEmailTemplateRepository } from '../../domain/interfaces/email-template-repository.interface';

@Injectable()
export class SendEmailService {
  private transporter: nodemailer.Transporter;
  private readonly logger = new Logger(SendEmailService.name);

  constructor(
    private readonly configService: ConfigService<EnvSchema>,
    @Inject(INJECTION_TOKENS.EMAIL_TEMPLATE_REPOSITORY)
    private readonly emailTemplateRepository: IEmailTemplateRepository
  ) {
    this.transporter = nodemailer.createTransport({
      host: this.configService.get<string>('SMTP_HOST'),
      port: this.configService.get<number>('SMTP_PORT'),
      secure: this.configService.get<string>('SMTP_SECURE') === 'true',
      auth: {
        user: this.configService.get<string>('SMTP_USER'),
        pass: this.configService.get<string>('SMTP_PASS'),
      },
    });

    this.transporter
      .verify()
      .then(() => this.logger.log('✅ Connected to SMTP server'))
      .catch((err) => {
        this.logger.error('❌ Failed to connect to SMTP server', err);
      });
  }

  /**
   * Executes sendEmail.
   * @param to Input parameter for sendEmail.
   * @param subject Input parameter for sendEmail.
   * @param html Input parameter for sendEmail.
   * @param text Input parameter for sendEmail.
   * @returns The result of sendEmail.
   */
  async sendEmail(
    to: string,
    subject: string,
    html: string,
    text?: string
  ): Promise<void> {
    try {
      await this.transporter.sendMail({
        from: `"No Reply" <${this.configService.get<string>('MAIL_FROM')}>`,
        to,
        subject,
        html,
        text,
      });

      this.logger.log(`✅ Email successfully sent to: ${to}`);
    } catch (error) {
      this.logger.error(`❌ Failed to send email to ${to}:`, error);
      if (
        error instanceof Error &&
        ('code' in error
          ? ['ECONNREFUSED', 'ETIMEDOUT', 'ESOCKET'].includes(
              String(error.code)
            )
          : false)
      ) {
        throw new ServiceUnavailableException(
          'Email service is currently unavailable.'
        );
      }

      throw new InternalServerErrorException('Failed to send email.');
    }
  }

  /**
   * Executes sendTemplateEmail.
   * @param to Input parameter for sendTemplateEmail.
   * @param templateName Input parameter for sendTemplateEmail.
   * @param variables Input parameter for sendTemplateEmail.
   * @returns The result of sendTemplateEmail.
   */
  async sendTemplateEmail(
    to: string,
    templateName: string,
    variables: Record<string, string>
  ): Promise<void> {
    const template =
      await this.emailTemplateRepository.findUniqueByName(templateName);

    if (!template) {
      throw new NotFoundException(
        `Email template "${templateName}" not found.`
      );
    }

    let htmlContent = template.bodyHtml;
    let textContent = template.bodyText || '';

    for (const [key, value] of Object.entries(variables)) {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      htmlContent = htmlContent.replace(regex, value);
      textContent = textContent.replace(regex, value);
    }

    await this.sendEmail(to, template.subject, htmlContent, textContent);
  }
}
