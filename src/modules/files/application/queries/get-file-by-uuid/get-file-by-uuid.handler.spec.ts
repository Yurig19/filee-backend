import { NotFoundException } from '@nestjs/common';
import { UploadService } from '../../services/upload.service';
import { GetFileByUuidHandler } from './get-file-by-uuid.handler';
import { GetFileByUuidQuery } from './get-file-by-uuid.query';

describe('GetFileByUuidHandler', () => {
  const now = new Date();
  const fileRepository = {
    findUnique: jest.fn(),
  };
  const uploadService = {
    getFileUrl: jest.fn(),
  } as unknown as UploadService;

  let handler: GetFileByUuidHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    handler = new GetFileByUuidHandler(fileRepository as never, uploadService);
  });

  it('should return public file data as-is', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue({
      uuid: 'file-1',
      filename: 'file.txt',
      mimetype: 'text/plain',
      key: 'file-key',
      path: '/uploads/file.txt',
      size: 10,
      isPrivate: false,
      storage: 'LOCAL',
      userUuid: 'user-1',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });

    const result = await handler.execute(
      new GetFileByUuidQuery('file-1', 'user-1', 'EMPLOYEE')
    );

    expect(result.path).toBe('/uploads/file.txt');
    expect(uploadService.getFileUrl).not.toHaveBeenCalled();
  });

  it('should override the path when the file is private and URL generation succeeds', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue({
      uuid: 'file-1',
      filename: 'file.txt',
      mimetype: 'text/plain',
      key: 'file-key',
      path: '/uploads/file.txt',
      size: 10,
      isPrivate: true,
      storage: 'LOCAL',
      userUuid: 'user-1',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
    jest
      .mocked(uploadService.getFileUrl)
      .mockResolvedValue({
        fileKey: 'file-key',
        fileUrl: 'https://signed-url.test/file.txt',
        isPrivate: true,
        expiresIn: 3600,
      });

    const result = await handler.execute(
      new GetFileByUuidQuery('file-1', 'user-1', 'EMPLOYEE')
    );

    expect(result.path).toBe('https://signed-url.test/file.txt');
  });

  it('should return the original file when private URL generation fails', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue({
      uuid: 'file-1',
      filename: 'file.txt',
      mimetype: 'text/plain',
      key: 'file-key',
      path: '/uploads/file.txt',
      size: 10,
      isPrivate: true,
      storage: 'LOCAL',
      userUuid: 'user-1',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });
    jest
      .mocked(uploadService.getFileUrl)
      .mockRejectedValue(new Error('signed url failed'));

    const result = await handler.execute(
      new GetFileByUuidQuery('file-1', 'user-1', 'EMPLOYEE')
    );

    expect(result.path).toBe('/uploads/file.txt');
  });

  it('should throw NotFoundException when the file does not exist', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue(null);

    await expect(
      handler.execute(new GetFileByUuidQuery('missing', 'user-1', 'EMPLOYEE'))
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('should throw when the requester does not own the file', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue({
      uuid: 'file-1',
      filename: 'file.txt',
      mimetype: 'text/plain',
      key: 'file-key',
      path: '/uploads/file.txt',
      size: 10,
      isPrivate: true,
      storage: 'LOCAL',
      userUuid: 'owner-1',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    });

    await expect(
      handler.execute(new GetFileByUuidQuery('file-1', 'user-2', 'EMPLOYEE'))
    ).rejects.toThrow('You do not have permission to access this file.');
  });
});
