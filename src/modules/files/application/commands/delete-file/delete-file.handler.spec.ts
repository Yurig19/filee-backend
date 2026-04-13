import {
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { UploadService } from '../../services/upload.service';
import { DeleteFileCommand } from './delete-file.command';
import { DeleteFileHandler } from './delete-file.handler';

describe('DeleteFileHandler', () => {
  const fileRepository = {
    findUnique: jest.fn(),
    updateDeletedAt: jest.fn(),
  };

  const uploadService = {
    deleteFile: jest.fn(),
  } as unknown as UploadService;

  let handler: DeleteFileHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    handler = new DeleteFileHandler(fileRepository as never, uploadService);
  });

  it('should delete the file and mark it as deleted', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue({
      uuid: 'file-1',
      key: 'file-key',
      userUuid: 'user-1',
      deletedAt: null,
    });
    jest.mocked(uploadService.deleteFile).mockResolvedValue({
      message: 'File deleted successfully.',
      fileKey: 'file-key',
    });
    jest.mocked(fileRepository.updateDeletedAt).mockResolvedValue(undefined);

    const result = await handler.execute(
      new DeleteFileCommand('file-1', 'user-1', 'EMPLOYEE')
    );

    expect(uploadService.deleteFile).toHaveBeenCalledWith('file-key');
    expect(fileRepository.updateDeletedAt).toHaveBeenCalledWith('file-1');
    expect(result).toEqual({
      statusCode: 200,
      success: true,
      message: 'File deleted successfully.',
    });
  });

  it('should throw NotFoundException when the file does not exist', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue(null);

    await expect(
      handler.execute(new DeleteFileCommand('missing', 'user-1', 'EMPLOYEE'))
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('should propagate storage errors', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue({
      uuid: 'file-1',
      key: 'file-key',
      userUuid: 'user-1',
      deletedAt: null,
    });
    jest
      .mocked(uploadService.deleteFile)
      .mockRejectedValue(new InternalServerErrorException('storage failed'));

    await expect(
      handler.execute(new DeleteFileCommand('file-1', 'user-1', 'EMPLOYEE'))
    ).rejects.toBeInstanceOf(InternalServerErrorException);
  });

  it('should forbid deletion by non-owners', async () => {
    jest.mocked(fileRepository.findUnique).mockResolvedValue({
      uuid: 'file-1',
      key: 'file-key',
      userUuid: 'owner-1',
      deletedAt: null,
    });

    await expect(
      handler.execute(new DeleteFileCommand('file-1', 'user-2', 'EMPLOYEE'))
    ).rejects.toThrow('You do not have permission to delete this file.');
  });
});
