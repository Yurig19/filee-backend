import { ErrorLog } from 'generated/prisma/client';
import { ReadListLogsDto } from '../../application/dtos/list-logs.dto';
import { ErrorLogEntity } from '../entities/error-logs.entity';

export class ErrorLogMapper {
  /**
   * Executes toDomain.
   * @param prismaLog Input parameter for toDomain.
   * @returns The result of toDomain.
   */
  toDomain(prismaLog: ErrorLog): ErrorLogEntity {
    return ErrorLogEntity.reconstitute({
      uuid: prismaLog.uuid,
      error: prismaLog.error || '',
      statusCode: prismaLog.statusCode || 500,
      statusText: prismaLog.statusText || 'Internal Server Error',
      method: prismaLog.method || 'UNKNOWN',
      path: prismaLog.path || '',
      ip: prismaLog.ip || 'unknown',
      userAgent: prismaLog.userAgent || 'unknown',
      createdAt: prismaLog.createdAt,
    });
  }

  /**
   * Executes toPersistence.
   * @param entity Input parameter for toPersistence.
   * @returns The result of toPersistence.
   */
  toPersistence(entity: ErrorLogEntity): {
    uuid: string;
    error: string;
    statusCode: number;
    statusText: string;
    method: string;
    path: string;
    ip: string;
    userAgent: string;
    createdAt: Date;
  } {
    return {
      uuid: entity.uuid,
      error: entity.error,
      statusCode: entity.statusCode,
      statusText: entity.statusText,
      method: entity.method,
      path: entity.path,
      ip: entity.ip,
      userAgent: entity.userAgent,
      createdAt: entity.createdAt,
    };
  }

  /**
   * Executes toReadDTO.
   * @param entity Input parameter for toReadDTO.
   * @returns The result of toReadDTO.
   */
  toReadDTO(entity: ErrorLogEntity): ReadListLogsDto {
    return {
      uuid: entity.uuid,
      error: entity.error,
      statusCode: entity.statusCode,
      statusText: entity.statusText,
      method: entity.method,
      path: entity.path,
      ip: entity.ip,
      userAgent: entity.userAgent,
      createdAt: entity.createdAt,
    };
  }

  /**
   * Executes prismaToListDTO.
   * @param prismaLog Input parameter for prismaToListDTO.
   * @returns The result of prismaToListDTO.
   */
  prismaToListDTO(prismaLog: ErrorLog): ReadListLogsDto {
    return {
      uuid: prismaLog.uuid,
      error: prismaLog.error || '',
      statusCode: prismaLog.statusCode || 500,
      statusText: prismaLog.statusText || '',
      method: prismaLog.method || '',
      path: prismaLog.path || '',
      ip: prismaLog.ip || '',
      userAgent: prismaLog.userAgent || '',
      createdAt: prismaLog.createdAt,
    };
  }

  /**
   * Executes prismaToDTOList.
   * @param prismaLogs Input parameter for prismaToDTOList.
   * @returns The result of prismaToDTOList.
   */
  prismaToDTOList(prismaLogs: ErrorLog[]): ReadListLogsDto[] {
    return prismaLogs.map((log) => this.prismaToListDTO(log));
  }
}
