import { EmailTemplate } from 'generated/prisma/client';
import { ReadEmailTemplateDto } from '../../application/dtos/read-template-email.dto';
import { EmailTemplateEntity } from '../entities/email-template.entity';

export class EmailTemplateMapper {
  /**
   * Executes toDomain.
   * @param prismaTemplate Input parameter for toDomain.
   * @returns The result of toDomain.
   */
  toDomain(prismaTemplate: EmailTemplate): EmailTemplateEntity {
    return EmailTemplateEntity.reconstitute({
      id: prismaTemplate.id,
      name: prismaTemplate.name,
      subject: prismaTemplate.subject,
      bodyHtml: prismaTemplate.bodyHtml,
      bodyText: prismaTemplate.bodyText,
      variables: prismaTemplate.variables,
      category: prismaTemplate.category,
      description: prismaTemplate.description,
      isActive: prismaTemplate.isActive,
      version: prismaTemplate.version,
      createdAt: prismaTemplate.createdAt,
      updatedAt: prismaTemplate.updatedAt,
    });
  }

  /**
   * Executes toPersistence.
   * @param entity Input parameter for toPersistence.
   * @returns The result of toPersistence.
   */
  toPersistence(entity: EmailTemplateEntity): {
    id: string;
    name: string;
    subject: string;
    bodyHtml: string;
    bodyText: string | null;
    variables: string[];
    category: string | null;
    description: string | null;
    isActive: boolean;
    version: number;
    createdAt: Date;
    updatedAt: Date;
  } {
    return {
      id: entity.id,
      name: entity.name,
      subject: entity.subject,
      bodyHtml: entity.bodyHtml,
      bodyText: entity.bodyText,
      variables: entity.variables,
      category: entity.category,
      description: entity.description,
      isActive: entity.isActive(),
      version: entity.version,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  /**
   * Executes toReadDTO.
   * @param entity Input parameter for toReadDTO.
   * @returns The result of toReadDTO.
   */
  toReadDTO(entity: EmailTemplateEntity): ReadEmailTemplateDto {
    return {
      id: entity.id,
      name: entity.name,
      subject: entity.subject,
      bodyHtml: entity.bodyHtml,
      bodyText: entity.bodyText ?? undefined,
      variables: entity.variables,
      category: entity.category ?? undefined,
      description: entity.description ?? undefined,
      isActive: entity.isActive(),
      version: entity.version,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }

  /**
   * Executes prismaToReadDTO.
   * @param prismaTemplate Input parameter for prismaToReadDTO.
   * @returns The result of prismaToReadDTO.
   */
  prismaToReadDTO(prismaTemplate: EmailTemplate): ReadEmailTemplateDto {
    return {
      id: prismaTemplate.id,
      name: prismaTemplate.name,
      subject: prismaTemplate.subject,
      bodyHtml: prismaTemplate.bodyHtml,
      bodyText: prismaTemplate.bodyText ?? undefined,
      variables: prismaTemplate.variables,
      category: prismaTemplate.category ?? undefined,
      description: prismaTemplate.description ?? undefined,
      isActive: prismaTemplate.isActive,
      version: prismaTemplate.version,
      createdAt: prismaTemplate.createdAt,
      updatedAt: prismaTemplate.updatedAt,
    };
  }

  /**
   * Executes prismaToDTOList.
   * @param prismaTemplates Input parameter for prismaToDTOList.
   * @returns The result of prismaToDTOList.
   */
  prismaToDTOList(prismaTemplates: EmailTemplate[]): ReadEmailTemplateDto[] {
    return prismaTemplates.map((template) => this.prismaToReadDTO(template));
  }
}
