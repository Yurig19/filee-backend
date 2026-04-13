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
import { CreateFileCommand } from './create-file.command';

@CommandHandler(CreateFileCommand)
export class CreateFileHandler implements ICommandHandler<CreateFileCommand> {
  private readonly logger = new Logger(CreateFileHandler.name);
  private readonly fileMapper = new FileMapper();

  constructor(
    @Inject(INJECTION_TOKENS.FILE_REPOSITORY)
    private readonly fileRepository: IFileRepository,
    private readonly uploadService: UploadService,
    private readonly configService: ConfigService<EnvSchema>,
    private readonly filesEventsPublisher: FilesEventsPublisher
  ) {}

  /**
   * Handles the create file command by uploading a file to S3 and creating a file record.
   * @param command Create file command containing file data
   * @returns Created file data with upload information
   */
  async execute(command: CreateFileCommand): Promise<ReadFileDto> {
    const { userData, file, isPrivate } = command;
    const { uuid: userUuid } = userData ?? {};

    const storageDriver = this.configService.get<string>('STORAGE_DRIVER', {
      infer: true,
    }) as 'local' | 's3';

    const storageType = mapStorageDriverToEnum(storageDriver);

    if (!userUuid) {
      this.logger.error('Failed to upload file: missing user UUID.');
      throw new BadRequestException('User UUID is required to upload file.');
    }

    if (!file) {
      throw new BadRequestException(
        'No file was uploaded. Please make sure you include a file in the form-data with the correct field name.'
      );
    }

    const { fileUrl, fileKey } = await this.uploadService.uploadFile(
      file,
      isPrivate ?? false
    );

    if (!fileUrl || !fileKey) {
      this.logger.error(
        'Failed to upload file to S3: missing file URL or key.'
      );
      throw new BadRequestException(
        'File upload failed. Unable to store on S3.'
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

    const savedFile = await this.fileRepository.create({
      filename: persistenceData.filename,
      mimetype: persistenceData.mimetype,
      key: persistenceData.key,
      path: persistenceData.path,
      size: persistenceData.size,
      isPrivate: persistenceData.isPrivate,
      storage: persistenceData.storage,
      userUuid: persistenceData.userUuid ?? '',
    });

    const readFile = this.fileMapper.prismaToReadDTO(savedFile);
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

    return readFile;
  }
}
