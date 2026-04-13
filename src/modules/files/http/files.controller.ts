import { ApiController } from '@/core/decorators/api-controller.decorator';
import { ApiEndpoint } from '@/core/decorators/methods.decorator';
import { GetUser } from '@/core/decorators/user-decorator';
import { DeleteDto } from '@/core/dtos/delete.dto';
import { RoleEnum } from '@/core/enums/role.enum';
import { ReadUserAuthDto } from '@/modules/users/application/dtos/read-user-auth.dto';
import {
  Param,
  ParseBoolPipe,
  ParseUUIDPipe,
  Query,
  Res,
  UploadedFile,
  UploadedFiles,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { Response } from 'express';
import { CreateFileCommand } from '../application/commands/create-file/create-file.command';
import { CreateFilesCommand } from '../application/commands/create-files/create-files.command';
import { DeleteFileCommand } from '../application/commands/delete-file/delete-file.command';
import { ReadFileDto } from '../application/dtos/read-file.dto';
import { GetFileByUuidQuery } from '../application/queries/get-file-by-uuid/get-file-by-uuid.query';
import { GetDownloadFileQuery } from '../application/queries/get-file-download/get-file-download.query';

@ApiController('files')
export class FilesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus
  ) {}

  /**
   * Executes async.
   * @param userData Input parameter for async.
   * @param file Input parameter for async.
   * @param isPrivate Input parameter for async.
   * @returns The result of async.
   */
  @ApiEndpoint({
    method: 'POST',
    path: '/create',
    summary: 'Create a file',
    description:
      'Uploads a file and creates a new file record in the system. Supports both public and private uploads.',
    operationId: 'createFile',
    responseType: ReadFileDto,
    successDescription: 'File successfully created',
    isAuth: true,
    isFile: 'any',
    queries: [
      {
        name: 'isPrivate',
        type: Boolean,
        required: false,
        description: 'private file',
      },
    ],
  })
  async(
    @GetUser() userData: ReadUserAuthDto,
    @UploadedFile() file: Express.Multer.File,
    @Query('isPrivate', ParseBoolPipe) isPrivate?: boolean
  ): Promise<ReadFileDto> {
    return this.commandBus.execute(
      new CreateFileCommand(userData, file, isPrivate)
    );
  }

  /**
   * Executes createFiles.
   * @param userData Input parameter for createFiles.
   * @param files Input parameter for createFiles.
   * @param isPrivate Input parameter for createFiles.
   * @returns The result of createFiles.
   */
  @ApiEndpoint({
    method: 'POST',
    path: '/create-multiple',
    summary: 'Upload multiple files',
    description:
      'Uploads multiple files and creates file records in the system. Supports both public and private uploads.',
    operationId: 'createFiles',
    responseType: [ReadFileDto],
    successDescription: 'Files successfully created',
    isAuth: true,
    isFile: 'array',
    queries: [
      {
        name: 'isPrivate',
        type: Boolean,
        required: false,
        description: 'Mark all files as private',
      },
    ],
  })
  async createFiles(
    @GetUser() userData: ReadUserAuthDto,
    @UploadedFiles() files: Express.Multer.File[],
    @Query('isPrivate', ParseBoolPipe) isPrivate?: boolean
  ): Promise<ReadFileDto[]> {
    return this.commandBus.execute(
      new CreateFilesCommand(userData, files, isPrivate)
    );
  }

  /**
   * Executes getFile.
   * @param uuid Input parameter for getFile.
   * @returns The result of getFile.
   */
  @ApiEndpoint({
    method: 'GET',
    path: '/:uuid',
    summary: 'Get file information',
    description:
      'Retrieves file information by UUID. For private files, generates a new signed URL.',
    operationId: 'getFile',
    responseType: ReadFileDto,
    successDescription: 'File information retrieved successfully',
    isAuth: true,
  })
  async getFile(
    @GetUser('uuid') requesterUuid: string,
    @GetUser('role') requesterRole: RoleEnum,
    @Param('uuid', ParseUUIDPipe) uuid: string
  ): Promise<ReadFileDto> {
    return this.queryBus.execute(
      new GetFileByUuidQuery(uuid, requesterUuid, requesterRole)
    );
  }

  /**
   * Executes downloadFile.
   * @param uuid Input parameter for downloadFile.
   * @param res Input parameter for downloadFile.
   * @returns The result of downloadFile.
   */
  @ApiEndpoint({
    method: 'GET',
    path: '/:uuid/download',
    summary: 'Download file',
    description:
      'Downloads the file content. Works for both public and private files.',
    operationId: 'downloadFile',
    successDescription: 'File downloaded successfully',
    isAuth: true,
    responseType: Buffer,
  })
  async downloadFile(
    @GetUser('uuid') requesterUuid: string,
    @GetUser('role') requesterRole: RoleEnum,
    @Param('uuid', ParseUUIDPipe) uuid: string,
    @Res() res: Response
  ): Promise<void> {
    const { buffer, filename, mimetype } = await this.queryBus.execute(
      new GetDownloadFileQuery(uuid, requesterUuid, requesterRole)
    );

    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', mimetype);
    res.send(buffer);
  }

  /**
   * Executes deleteFile.
   * @param uuid Input parameter for deleteFile.
   * @returns The result of deleteFile.
   */
  @ApiEndpoint({
    method: 'DELETE',
    path: '/:uuid',
    summary: 'Delete file',
    description:
      'Deletes a file from storage and marks it as deleted in the database. The file cannot be recovered after deletion.',
    operationId: 'deleteFile',
    responseType: DeleteDto,
    successDescription: 'File successfully deleted',
    isAuth: true,
  })
  async deleteFile(
    @GetUser('uuid') requesterUuid: string,
    @GetUser('role') requesterRole: RoleEnum,
    @Param('uuid', ParseUUIDPipe) uuid: string
  ): Promise<DeleteDto> {
    return this.commandBus.execute(
      new DeleteFileCommand(uuid, requesterUuid, requesterRole)
    );
  }
}
