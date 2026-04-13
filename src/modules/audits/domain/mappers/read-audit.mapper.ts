import { AuditEntity } from '@/modules/audits/domain/entities/audit.entity';
import { Audit } from 'generated/prisma/client';
import { ReadAuditsListDto } from '../../application/dtos/list-audits.dto';

export class AuditReadMapper {
  /**
   * Serializes nullable JSON fields to stable string values.
   * @param value Input parameter for serializeJson.
   * @returns The serialized JSON string.
   */
  private serializeJson(value: unknown): string {
    if (value == null) {
      return '';
    }

    return typeof value === 'string' ? value : JSON.stringify(value);
  }

  /**
   * Executes toListDTO.
   * @param entity Input parameter for toListDTO.
   * @returns The result of toListDTO.
   */
  toListDTO(entity: Audit): ReadAuditsListDto {
    return {
      uuid: entity.uuid,
      entity: entity.entity ?? '',
      method: entity.method ?? '',
      url: entity.url,
      userAgent: entity.userAgent,
      userUuid: entity.userUuid,
      newData: this.serializeJson(entity.newData),
      oldData: this.serializeJson(entity.oldData),
      ip: entity.ip,
      createdAt: entity.createdAt,
    };
  }
}
