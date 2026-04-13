import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { CreateFileHandler } from './application/commands/create-file/create-file.handler';
import { CreateFilesHandler } from './application/commands/create-files/create-files.handler';
import { GetFileByUuidHandler } from './application/queries/get-file-by-uuid/get-file-by-uuid.handler';
import { GetDownloadFileHandler } from './application/queries/get-file-download/get-file-download.handler';
import { UploadService } from './application/services/upload.service';
import { INJECTION_TOKENS } from './domain/constants/injection-token';
import { FilesController } from './http/files.controller';
import { FileRepository } from './infrastructure/repositories/file.repository';

const commandHandlers = [CreateFileHandler, CreateFilesHandler];
const queryHandlers = [GetFileByUuidHandler, GetDownloadFileHandler];

@Module({
  imports: [CqrsModule],
  controllers: [FilesController],
  providers: [
    {
      provide: INJECTION_TOKENS.FILE_REPOSITORY,
      useClass: FileRepository,
    },
    UploadService,
    ...commandHandlers,
    ...queryHandlers,
  ],
  exports: [UploadService, INJECTION_TOKENS.FILE_REPOSITORY],
})
export class FileModule {}
