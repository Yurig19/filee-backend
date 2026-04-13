import { DeleteDto } from '@/core/dtos/delete.dto';
import { HttpStatusCodeEnum } from '@/core/enums/errors/statusCodeErrors.enum';
import { RoleEnum } from '@/core/enums/role.enum';
import {
  ForbiddenException,
  Inject,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { INJECTION_TOKENS } from '../../../domain/constants/injection-token';
import { IFileRepository } from '../../../domain/interfaces/file-repository.interface';
import { UploadService } from '../../services/upload.service';
import { DeleteFileCommand } from './delete-file.command';

@CommandHandler(DeleteFileCommand)
export class DeleteFileHandler implements ICommandHandler<DeleteFileCommand> {
  private readonly logger = new Logger(DeleteFileHandler.name);

  constructor(
    @Inject(INJECTION_TOKENS.FILE_REPOSITORY)
    private readonly fileRepository: IFileRepository,
    private readonly uploadService: UploadService
  ) {}

  /**
   * Handles the delete file command by removing the file from storage and database
   * @param command Delete file command containing file UUID
   * @returns Success message
   */
  async execute(command: DeleteFileCommand): Promise<DeleteDto> {
    const { uuid, requesterRole, requesterUuid } = command;

    const file = await this.fileRepository.findUnique(uuid);

    if (!file || file.deletedAt) {
      this.logger.error(`File not found for deletion: ${uuid}`);
      throw new NotFoundException('File not found.');
    }

    if (
      requesterRole !== RoleEnum.admin &&
      (!file.userUuid || file.userUuid !== requesterUuid)
    ) {
      throw new ForbiddenException(
        'You do not have permission to delete this file.'
      );
    }

    try {
      await this.uploadService.deleteFile(file.key ?? '');

      await this.fileRepository.updateDeletedAt(uuid);

      this.logger.log(`File deleted successfully: ${uuid}`);

      return {
        statusCode: HttpStatusCodeEnum.OK,
        success: true,
        message: 'File deleted successfully.',
      };
    } catch (error) {
      this.logger.error(`Error deleting file ${uuid}`, error);

      throw error;
    }
  }
}
