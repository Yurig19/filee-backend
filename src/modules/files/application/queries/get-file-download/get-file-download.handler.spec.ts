import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { UploadService } from '../../services/upload.service';
import { GetDownloadFileHandler } from './get-file-download.handler';
import { GetDownloadFileQuery } from './get-file-download.query';

describe('GetDownloadFileHandler', () => {
  const fileRepository = {
    findUnique: jest.fn(),
  };
  const uploadService = {
    downloadFile: jest.fn(),
  } as unknown as UploadService;

  let handler: GetDownloadFileHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    handler = new GetDownloadFileHandler(
      fileRepository as never,
      uploadService
    );
  });

  it('should return file buffer and metadata', async () => {
    const buffer = Buffer.from('content');
    jest.mocked(fileRepository.findUnique).mockResolvedValue({
      uuid: 'file-1',
      key: 'file-key',
      filename: 'file.txt',
      mimetype: 'text/plain',
      userUuid: 'user-1',
      deletedAt: null,
    });
    jest.mocked(uploadService.downloadFile).mockResolvedValue(buffer);

    const result = await handler.execute(
      new GetDownloadFileQuery('file-1', 'user-1', 'EMPLOYEE')
    );

    expect(result).toEqual({
      buffer,
      filename: 'file.txt',
      mimetype: 'text/plain',
    });
  });

  it('should throw NotFoundException when the file does not exist', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue(null);

    await expect(
      handler.execute(new GetDownloadFileQuery('missing', 'user-1', 'EMPLOYEE'))
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('should propagate download errors', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue({
      uuid: 'file-1',
      key: 'file-key',
      filename: 'file.txt',
      mimetype: 'text/plain',
      userUuid: 'user-1',
      deletedAt: null,
    });
    jest
      .mocked(uploadService.downloadFile)
      .mockRejectedValue(new InternalServerErrorException('download failed'));

    await expect(
      handler.execute(new GetDownloadFileQuery('file-1', 'user-1', 'EMPLOYEE'))
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('should forbid downloads from non-owners', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue({
      uuid: 'file-1',
      key: 'file-key',
      filename: 'file.txt',
      mimetype: 'text/plain',
      userUuid: 'owner-1',
      deletedAt: null,
    });

    await expect(
      handler.execute(new GetDownloadFileQuery('file-1', 'user-2', 'EMPLOYEE'))
    ).rejects.toThrow('You do not have permission to download this file.');
  });
});
