import { RoleEnum } from '@/core/enums/role.enum';
import { prisma } from '@/core/lib/prisma';
import { CreateFileCommand } from '@/modules/files/application/commands/create-file/create-file.command';
import { CreateFileHandler } from '@/modules/files/application/commands/create-file/create-file.handler';
import { FileModule } from '@/modules/files/files.module';
import { ReadUserAuthDto } from '@/modules/users/application/dtos/read-user-auth.dto';
import { createIntegrationModule } from '@/test/setup/integration';
import { disconnectPrisma, resetDatabase } from '@/test/setup/prisma';
import { BadRequestException, INestApplication } from '@nestjs/common';

describe('CreateFileHandler (REAL INTEGRATION)', () => {
  let app: INestApplication;

  let handler: CreateFileHandler;

  const mockUser: ReadUserAuthDto = {
    uuid: 'user-test-uuid',
    name: 'Test User',
    email: 'test@example.com',
    role: RoleEnum.admin,
    roleUuid: 'role-admin-uuid',
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: new Date(),
  };

  const mockFile = {
    originalname: 'real-test.txt',
    mimetype: 'text/plain',
    buffer: Buffer.from('testing content'),
    size: 17,
    fieldname: 'file',
    encoding: '7bit',
    stream: null,
    destination: '',
    filename: '',
    path: '',
  } as unknown as Express.Multer.File;

  beforeAll(async () => {
    const module = await createIntegrationModule({
      imports: [FileModule],
    });

    app = module.createNestApplication();

    handler = module.get(CreateFileHandler);

    await app.init();
  });

  beforeEach(async () => {
    await resetDatabase();

    await prisma.role.create({
      data: {
        uuid: mockUser.roleUuid,
        name: 'Admin',
        type: RoleEnum.admin,
      },
    });

    await prisma.user.create({
      data: {
        uuid: mockUser.uuid,
        name: mockUser.name,
        email: mockUser.email,
        password: 'hashed-password',
        roleUuid: mockUser.roleUuid,
      },
    });
  });

  afterAll(async () => {
    await app.close();
    await disconnectPrisma();
  });

  it('should upload file and persist in database (REAL)', async () => {
    const command = new CreateFileCommand(mockUser, mockFile, false);

    const result = await handler.execute(command);

    expect(result).toHaveProperty('uuid');
    expect(result.filename).toBe(mockFile.originalname);
    expect(result.mimetype).toBe(mockFile.mimetype);
    expect(result.size).toBe(mockFile.size);

    const dbRecord = await prisma.file.findUnique({
      where: { uuid: result.uuid },
    });

    expect(dbRecord).not.toBeNull();
    if (!dbRecord) {
      throw new Error('Expected file record to be persisted.');
    }
    expect(dbRecord.filename).toBe('real-test.txt');
    expect(dbRecord.path).toBeDefined();
    expect(dbRecord.key).toBeDefined();
  });

  it('should throw BadRequestException when file is missing', async () => {
    const command = new CreateFileCommand(
      mockUser,
      undefined as unknown as Express.Multer.File,
      false
    );

    await expect(handler.execute(command)).rejects.toThrow(BadRequestException);
  });
});
