import { File } from 'generated/prisma/client';
import { ReadFileDto } from '../../application/dtos/read-file.dto';
import { FileEntity } from '../entities/file.entity';
import { FileStorageEnum } from '../enums/file.enum';

export class FileMapper {
  /**
   * Executes toDomain.
   * @param prismaFile Input parameter for toDomain.
   * @returns The result of toDomain.
   */
  toDomain(prismaFile: File): FileEntity {
    return FileEntity.reconstitute({
      uuid: prismaFile.uuid,
      filename: prismaFile.filename || '',
      mimetype: prismaFile.mimetype || '',
      key: prismaFile.key || '',
      path: prismaFile.path || '',
      size: prismaFile.size || 0,
      isPrivate: prismaFile.isPrivate ?? false,
      storage: (prismaFile.storage as FileStorageEnum) || FileStorageEnum.LOCAL,
      userUuid: prismaFile.userUuid,
      createdAt: prismaFile.createdAt,
      updatedAt: prismaFile.updatedAt,
      deletedAt: prismaFile.deletedAt,
    });
  }

  /**
   * Executes toPersistence.
   * @param entity Input parameter for toPersistence.
   * @returns The result of toPersistence.
   */
  toPersistence(entity: FileEntity): {
    uuid: string;
    filename: string;
    mimetype: string;
    key: string;
    path: string;
    size: number;
    isPrivate: boolean;
    storage: string;
    userUuid: string | null;
    createdAt: Date;
    updatedAt: Date;
    deletedAt: Date | null;
  } {
    return {
      uuid: entity.uuid,
      filename: entity.filename,
      mimetype: entity.mimetype,
      key: entity.key,
      path: entity.path,
      size: entity.size,
      isPrivate: entity.isPrivate(),
      storage: entity.storage,
      userUuid: entity.userUuid,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      deletedAt: entity.deletedAt,
    };
  }

  /**
   * Executes toReadDTO.
   * @param entity Input parameter for toReadDTO.
   * @returns The result of toReadDTO.
   */
  toReadDTO(entity: FileEntity): ReadFileDto {
    return {
      uuid: entity.uuid,
      filename: entity.filename,
      mimetype: entity.mimetype,
      key: entity.key,
      path: entity.path,
      size: entity.size,
      isPrivate: entity.isPrivate(),
      storage: entity.storage,
      userUuid: entity.userUuid ?? undefined,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
      deletedAt: entity.deletedAt ?? undefined,
    };
  }

  /**
   * Executes prismaToReadDTO.
   * @param prismaFile Input parameter for prismaToReadDTO.
   * @returns The result of prismaToReadDTO.
   */
  prismaToReadDTO(prismaFile: File): ReadFileDto {
    return {
      uuid: prismaFile.uuid,
      filename: prismaFile.filename || undefined,
      mimetype: prismaFile.mimetype || undefined,
      key: prismaFile.key || undefined,
      path: prismaFile.path || undefined,
      size: prismaFile.size || undefined,
      isPrivate: prismaFile.isPrivate ?? undefined,
      storage: prismaFile.storage || undefined,
      userUuid: prismaFile.userUuid || undefined,
      createdAt: prismaFile.createdAt,
      updatedAt: prismaFile.updatedAt,
      deletedAt: prismaFile.deletedAt || undefined,
    };
  }

  /**
   * Executes toDTOList.
   * @param entities Input parameter for toDTOList.
   * @returns The result of toDTOList.
   */
  toDTOList(entities: FileEntity[]): ReadFileDto[] {
    return entities.map((entity) => this.toReadDTO(entity));
  }

  /**
   * Executes prismaToDTOList.
   * @param prismaFiles Input parameter for prismaToDTOList.
   * @returns The result of prismaToDTOList.
   */
  prismaToDTOList(prismaFiles: File[]): ReadFileDto[] {
    return prismaFiles.map((file) => this.prismaToReadDTO(file));
  }
}
