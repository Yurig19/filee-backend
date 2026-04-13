import { randomUUID } from 'node:crypto';
import { EnvSchema } from '@/core/config/env/env.schema';
import { FileCreatedEventPayload } from '@/core/messaging/contracts/file-created.event';
import { BadRequestException, Inject, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { INJECTION_TOKENS } from '../../../domain/constants/injection-token';
import { FileEntity } from '../../../domain/entities/file.entity';
import { IFileRepository } from '../../../domain/interfaces/file-repository.interface';
import { FileMapper } from '../../../domain/mappers/file.mapper';
import { ReadFileDto } from '../../dtos/read-file.dto';
import { mapStorageDriverToEnum } from '../../helpers/storage.helper';
import { FilesEventsPublisher } from '../../services/files-events.publisher';
import { UploadService } from '../../services/upload.service';
import { CreateFilesCommand } from './create-files.command';

@CommandHandler(CreateFilesCommand)
export class CreateFilesHandler implements ICommandHandler<CreateFilesCommand> {
  private readonly logger = new Logger(CreateFilesHandler.name);
  private readonly fileMapper = new FileMapper();

  constructor(
    @Inject(INJECTION_TOKENS.FILE_REPOSITORY)
    private readonly fileRepository: IFileRepository,
    private readonly uploadService: UploadService,
    private readonly configService: ConfigService<EnvSchema>,
    private readonly filesEventsPublisher: FilesEventsPublisher
  ) {}

  /**
   * Handles the create multiple files command
   * @param command Create files command containing files data
   * @returns Array of created files with upload information
   */
  async execute(command: CreateFilesCommand): Promise<ReadFileDto[]> {
    const { userData, files, isPrivate } = command;
    const { uuid: userUuid } = userData ?? {};

    if (!userUuid) {
      this.logger.error('Failed to upload files: missing user UUID.');
      throw new BadRequestException('User UUID is required to upload files.');
    }

    if (!files || files.length === 0) {
      throw new BadRequestException('No files were uploaded.');
    }

    const uploadedFiles = await this.uploadService.uploadFiles(
      files,
      isPrivate ?? false
    );

    const savedFiles = await Promise.all(
      files.map(async (file, index) => {
        const { fileUrl, fileKey } = uploadedFiles[index];

        const storageDriver = this.configService.get<string>('STORAGE_DRIVER', {
          infer: true,
        }) as 'local' | 's3';

        const storageType = mapStorageDriverToEnum(storageDriver);

        if (!fileUrl || !fileKey) {
          this.logger.error(
            `Failed to upload file ${file.originalname}: missing file URL or key.`
          );
          throw new BadRequestException(
            `File upload failed for ${file.originalname}.`
          );
        }

        const fileEntity = FileEntity.create({
          filename: file.originalname,
          mimetype: file.mimetype,
          key: fileKey,
          path: fileUrl,
          size: file.size,
          isPrivate: isPrivate ?? false,
          storage: storageType,
          userUuid,
        });

        const persistenceData = this.fileMapper.toPersistence(fileEntity);

        return await this.fileRepository.create({
          filename: persistenceData.filename,
          mimetype: persistenceData.mimetype,
          key: persistenceData.key,
          path: persistenceData.path,
          size: persistenceData.size,
          isPrivate: persistenceData.isPrivate,
          storage: persistenceData.storage,
          userUuid: persistenceData.userUuid ?? undefined,
        });
      })
    );

    const readFiles = savedFiles.map((file) =>
      this.fileMapper.prismaToReadDTO(file)
    );

    await Promise.all(
      readFiles.map(async (readFile) => {
        const eventPayload: FileCreatedEventPayload = {
          eventId: randomUUID(),
          eventType: 'file.created.v1',
          eventVersion: 1,
          occurredAt: new Date().toISOString(),
          source: 'api-gateway',
          correlationId: randomUUID(),
          causationId: null,
          fileUuid: readFile.uuid,
          filename: readFile.filename ?? '',
          mimetype: readFile.mimetype ?? 'application/octet-stream',
          size: readFile.size ?? 0,
          isPrivate: readFile.isPrivate ?? false,
          storage: readFile.storage ?? 'local',
          userUuid: readFile.userUuid ?? null,
          createdAt: readFile.createdAt.toISOString(),
        };

        await this.filesEventsPublisher.publishFileCreated(eventPayload);
      })
    );

    return readFiles;
  }
}
