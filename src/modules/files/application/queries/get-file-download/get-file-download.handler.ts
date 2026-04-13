import { RoleEnum } from '@/core/enums/role.enum';
import {
  ForbiddenException,
  Inject,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { INJECTION_TOKENS } from '../../../domain/constants/injection-token';
import { IFileRepository } from '../../../domain/interfaces/file-repository.interface';
import { UploadService } from '../../services/upload.service';
import { GetDownloadFileQuery } from './get-file-download.query';

/**
 * Represents the FileDownloadResult contract.
 */
export interface FileDownloadResult {
  buffer: Buffer;
  filename: string;
  mimetype: string;
}

@QueryHandler(GetDownloadFileQuery)
export class GetDownloadFileHandler
  implements IQueryHandler<GetDownloadFileQuery>
{
  private readonly logger = new Logger(GetDownloadFileHandler.name);

  constructor(
    @Inject(INJECTION_TOKENS.FILE_REPOSITORY)
    private readonly fileRepository: IFileRepository,
    private readonly uploadService: UploadService
  ) {}

  /**
   * Handles the download file query by retrieving the file buffer
   * @param query Download file query containing file UUID
   * @returns File buffer and metadata
   */
  async execute(query: GetDownloadFileQuery): Promise<FileDownloadResult> {
    const { uuid, requesterRole, requesterUuid } = query;

    const file = await this.fileRepository.findUnique(uuid);

    if (!file || file.deletedAt) {
      this.logger.error(`File not found for download: ${uuid}`);
      throw new NotFoundException('File not found.');
    }

    if (
      requesterRole !== RoleEnum.admin &&
      (!file.userUuid || file.userUuid !== requesterUuid)
    ) {
      throw new ForbiddenException(
        'You do not have permission to download this file.'
      );
    }

    const buffer = await this.uploadService.downloadFile(file.key ?? '');

    return {
      buffer,
      filename: file.filename ?? '',
      mimetype: file.mimetype ?? '',
    };
  }
}
