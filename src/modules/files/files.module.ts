import { EnvSchema } from '@/core/config/env/env.schema';
import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { CreateFileHandler } from './application/commands/create-file/create-file.handler';
import { CreateFilesHandler } from './application/commands/create-files/create-files.handler';
import { GetFileByUuidHandler } from './application/queries/get-file-by-uuid/get-file-by-uuid.handler';
import { GetDownloadFileHandler } from './application/queries/get-file-download/get-file-download.handler';
import { FilesEventsPublisher } from './application/services/files-events.publisher';
import { UploadService } from './application/services/upload.service';
import { INJECTION_TOKENS } from './domain/constants/injection-token';
import { FILES_MESSAGING_TOKENS } from './domain/constants/messaging-token';
import { FilesController } from './http/files.controller';
import { FileRepository } from './infrastructure/repositories/file.repository';

const commandHandlers = [CreateFileHandler, CreateFilesHandler];
const queryHandlers = [GetFileByUuidHandler, GetDownloadFileHandler];

@Module({
  imports: [
    CqrsModule,
    ConfigModule,
    ClientsModule.registerAsync([
      {
        name: FILES_MESSAGING_TOKENS.FILES_EVENTS_CLIENT,
        imports: [ConfigModule],
        useFactory: (configService: ConfigService<EnvSchema>) => ({
          transport: Transport.RMQ,
          options: {
            urls: [
              configService.get<string>(
                'RABBITMQ_URL',
                'amqp://guest:guest@localhost:5672'
              ),
            ],
            queue: configService.get<string>(
              'RABBITMQ_FILES_QUEUE',
              'files.events'
            ),
            queueOptions: {
              durable: true,
            },
          },
        }),
        inject: [ConfigService],
      },
    ]),
  ],
  controllers: [FilesController],
  providers: [
    {
      provide: INJECTION_TOKENS.FILE_REPOSITORY,
      useClass: FileRepository,
    },
    UploadService,
    FilesEventsPublisher,
    ...commandHandlers,
    ...queryHandlers,
  ],
  exports: [
    UploadService,
    FilesEventsPublisher,
    INJECTION_TOKENS.FILE_REPOSITORY,
  ],
})
export class FileModule {}
