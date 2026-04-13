import { promises as fs } from 'node:fs';
import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UploadService } from './upload.service';

jest.mock('node:fs', () => ({
  promises: {
    mkdir: jest.fn().mockResolvedValue(undefined),
    readFile: jest.fn(),
  },
}));

describe('UploadService', () => {
  let service: UploadService;

  const configService = {
    get: jest.fn((key: string, defaultValue?: unknown) => {
      const values: Record<string, unknown> = {
        STORAGE_DRIVER: 'local',
        UPLOAD_PATH: 'uploads-test',
        APP_URL: 'http://localhost:3000',
      };

      return values[key] ?? defaultValue;
    }),
  } as unknown as ConfigService;

  beforeEach(() => {
    jest.clearAllMocks();
    service = new UploadService(configService as ConfigService<never>);
  });

  it('should throw NotFoundException when the local file is missing', async () => {
    (fs.readFile as jest.Mock).mockRejectedValue(
      Object.assign(new Error('missing'), { code: 'ENOENT' })
    );

    await expect(service.downloadFile('missing.txt')).rejects.toBeInstanceOf(
      NotFoundException
    );
  });

  it('should throw InternalServerErrorException on unexpected local read errors', async () => {
    (fs.readFile as jest.Mock).mockRejectedValue(new Error('disk failure'));

    await expect(service.downloadFile('broken.txt')).rejects.toBeInstanceOf(
      InternalServerErrorException
    );
  });

  it('should throw InternalServerErrorException for unexpected S3 errors', async () => {
    const mutableService = service as unknown as {
      storageDriver: string;
      bucketName: string;
      s3Client: { send: jest.Mock };
    };

    mutableService.storageDriver = 's3';
    mutableService.bucketName = 'test-bucket';
    mutableService.s3Client = {
      send: jest.fn().mockRejectedValue(new Error('s3 unavailable')),
    };

    await expect(service.downloadFile('file-key')).rejects.toBeInstanceOf(
      InternalServerErrorException
    );
  });
});
