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
import { FileMapper } from '../../../domain/mappers/file.mapper';
import { ReadFileDto } from '../../dtos/read-file.dto';
import { UploadService } from '../../services/upload.service';
import { GetFileByUuidQuery } from './get-file-by-uuid.query';

@QueryHandler(GetFileByUuidQuery)
export class GetFileByUuidHandler implements IQueryHandler<GetFileByUuidQuery> {
  private readonly logger = new Logger(GetFileByUuidHandler.name);
  private readonly fileMapper = new FileMapper();

  constructor(
    @Inject(INJECTION_TOKENS.FILE_REPOSITORY)
    private readonly fileRepository: IFileRepository,
    private readonly uploadService: UploadService
  ) {}

  /**
   * Handles the get file query by retrieving file information
   * @param query Get file query containing file UUID
   * @returns File information with access URL
   */
  async execute(query: GetFileByUuidQuery): Promise<ReadFileDto> {
    const { uuid, requesterRole, requesterUuid } = query;

    const file = await this.fileRepository.findUnique(uuid);

    if (!file || file.deletedAt) {
      this.logger.error(`File not found: ${uuid}`);
      throw new NotFoundException('File not found.');
    }

    if (
      requesterRole !== RoleEnum.admin &&
      (!file.userUuid || file.userUuid !== requesterUuid)
    ) {
      throw new ForbiddenException(
        'You do not have permission to access this file.'
      );
    }

    if (file.isPrivate) {
      try {
        const { fileUrl } = await this.uploadService.getFileUrl(
          file.key ?? '',
          true
        );

        const fileDto = this.fileMapper.prismaToReadDTO(file);

        return {
          ...fileDto,
          path: fileUrl ?? undefined,
        };
      } catch (error) {
        this.logger.error('Error generating file URL', error);
      }
    }

    return this.fileMapper.prismaToReadDTO(file);
  }
}
