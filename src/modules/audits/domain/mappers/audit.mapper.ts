import { AuditEntity } from '@/modules/audits/domain/entities/audit.entity';
import { Audit } from 'generated/prisma/client';

export class AuditMapper {
  /**
   * Executes toDomain.
   * @param prismaAudit Input parameter for toDomain.
   * @returns The result of toDomain.
   */
  toDomain(prismaAudit: Audit): AuditEntity {
    return AuditEntity.reconstitute({
      uuid: prismaAudit.uuid,
      entity: prismaAudit.entity,
      method: prismaAudit.method,
      userUuid: prismaAudit.userUuid,
      oldData: prismaAudit.oldData?.toString() ?? '',
      newData: prismaAudit.newData?.toString() ?? '',
      url: prismaAudit.url,
      ip: prismaAudit.ip,
      userAgent: prismaAudit.userAgent,
      createdAt: prismaAudit.createdAt,
    });
  }

  /**
   * Executes toPersistence.
   * @param entity Input parameter for toPersistence.
   * @returns The result of toPersistence.
   */
  toPersistence(entity: AuditEntity) {
    return {
      uuid: entity.uuid,
      entity: entity.entity,
      method: entity.method,
      userUuid: entity.userUuid,
      oldData: entity.oldData,
      newData: entity.newData,
      url: entity.url,
      ip: entity.ip,
      userAgent: entity.userAgent,
      createdAt: entity.createdAt,
    };
  }
}
