import { prisma } from '@/core/lib/prisma';
import { Injectable } from '@nestjs/common';
import { EmailTemplate } from 'generated/prisma/client';
import { IEmailTemplateRepository } from '../../domain/interfaces/email-template-repository.interface';

@Injectable()
export class EmailTemplateRepository implements IEmailTemplateRepository {
  /**
   * Executes findUniqueByName.
   * @param name Input parameter for findUniqueByName.
   * @returns The result of findUniqueByName.
   */
  async findUniqueByName(name: string): Promise<EmailTemplate | null> {
    return prisma.emailTemplate.findUnique({
      where: { name },
    });
  }

  /**
   * Executes create.
   * @param data Input parameter for create.
   * @returns The result of create.
   */
  async create(data: {
    name: string;
    subject: string;
    bodyHtml: string;
    bodyText?: string;
    variables?: string[];
    category?: string;
    description?: string;
    isActive?: boolean;
    version?: number;
  }): Promise<EmailTemplate> {
    return prisma.emailTemplate.create({
      data,
    });
  }
}
