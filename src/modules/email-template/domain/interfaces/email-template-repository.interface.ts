import { EmailTemplate } from 'generated/prisma/client';

/**
 * Represents the IEmailTemplateRepository contract.
 */
export interface IEmailTemplateRepository {
  findUniqueByName(name: string): Promise<EmailTemplate | null>;

  create(data: {
    name: string;
    subject: string;
    bodyHtml: string;
    bodyText?: string;
    variables?: string[];
    category?: string;
    description?: string;
    isActive?: boolean;
    version?: number;
  }): Promise<EmailTemplate>;
}
