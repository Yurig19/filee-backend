import { BadRequestException } from '@nestjs/common';
import { FileStorageEnum } from '../../domain/enums/file.enum';

/**
 * Mapeia o storage driver do .env para o enum FileStorageEnum
 * @param driver Storage driver do .env
 * @returns FileStorageEnum correspondente
 * @throws BadRequestException se o driver não for suportado
 */
export const mapStorageDriverToEnum = (
  driver: 'local' | 's3'
): FileStorageEnum => {
  const storageMap: Record<'local' | 's3', FileStorageEnum> = {
    local: FileStorageEnum.LOCAL,
    s3: FileStorageEnum.S3,
  };

  const storage = storageMap[driver];

  if (!storage) {
    throw new BadRequestException(
      `Unsupported storage driver: ${driver}. Supported drivers: local, s3`
    );
  }

  return storage;
};
