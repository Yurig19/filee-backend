import { RoleEnum } from '@/core/enums/role.enum';
import { prisma } from '@/core/lib/prisma';
import { RolesModule } from '@/modules/roles/roles.module';
import { createIntegrationModule } from '@/test/setup/integration';
import { disconnectPrisma, resetDatabase } from '@/test/setup/prisma';
import { ConflictException } from '@nestjs/common';
import { UserModule } from '../../../users.module';
import { CreateUserDto } from '../../dtos/create-user.dto';
import { CreateUserCommand } from './create-user.command';
import { CreateUserHandler } from './create-user.handler';

describe('CreateUserHandler (integration)', () => {
  let handler: CreateUserHandler;

  const mockDto: CreateUserDto = {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'Secret@123',
    role: RoleEnum.admin,
  };

  beforeAll(async () => {
    const module = await createIntegrationModule({
      imports: [UserModule, RolesModule],
    });

    handler = module.get<CreateUserHandler>(CreateUserHandler);
  });

  beforeEach(async () => {
    await resetDatabase();

    await prisma.role.create({
      data: {
        type: RoleEnum.admin,
        name: 'admin',
      },
    });
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  it('should create user and return ReadUserDto', async () => {
    const command = new CreateUserCommand(mockDto);

    const result = await handler.execute(command);

    expect(result).toMatchObject({
      uuid: expect.any(String),
      name: mockDto.name,
      email: mockDto.email,
      roleUuid: expect.any(String),
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
      deletedAt: null,
    });

    const userInDb = await prisma.user.findUnique({
      where: { email: mockDto.email },
    });
    expect(userInDb).toBeTruthy();
  });

  it('should throw ConflictException if user already exists', async () => {
    const command = new CreateUserCommand(mockDto);
    await handler.execute(command);

    await expect(handler.execute(command)).rejects.toThrow(ConflictException);
    await expect(handler.execute(command)).rejects.toThrow(
      'User already exists with this email.'
    );
  });
});
