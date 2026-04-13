import { RoleEnum } from '@/core/enums/role.enum';
import { prisma } from '@/core/lib/prisma';
import { RolesModule } from '@/modules/roles/roles.module';
import { createIntegrationModule } from '@/test/setup/integration';
import { disconnectPrisma, resetDatabase } from '@/test/setup/prisma';
import { BadRequestException } from '@nestjs/common';
import { AuthModule } from '../../../auth.module';
import { AuthRegisterCommand } from './auth-register.command';
import { AuthRegisterHandler } from './auth-register.handler';

describe('AuthRegisterHandler (integration)', () => {
  let handler: AuthRegisterHandler;

  const mockDto = {
    name: 'Jane Doe',
    email: 'jane@example.com',
    password: 'Password@123',
    role: RoleEnum.employee,
  };

  beforeAll(async () => {
    const module = await createIntegrationModule({
      imports: [AuthModule, RolesModule],
    });

    handler = module.get(AuthRegisterHandler);
  });

  beforeEach(async () => {
    await resetDatabase();

    await prisma.role.create({
      data: {
        type: RoleEnum.employee,
        name: 'employee',
      },
    });
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  it('should register user and return accessToken and user data', async () => {
    const command = new AuthRegisterCommand(mockDto);

    const result = await handler.execute(command);

    expect(result.accessToken).toBeDefined();
    expect(typeof result.accessToken).toBe('string');

    expect(result.user).toMatchObject({
      name: mockDto.name,
      email: mockDto.email,
    });

    expect(result.user.uuid).toBeDefined();
    expect(result.user.createdAt).toBeInstanceOf(Date);

    const userInDb = await prisma.user.findUnique({
      where: { email: mockDto.email },
    });

    expect(userInDb).not.toBeNull();
  });

  it('should throw BadRequestException if email already exists', async () => {
    await prisma.user.create({
      data: {
        name: mockDto.name,
        email: mockDto.email,
        password: 'hashed-password',
        roleUuid: (
          await prisma.role.findFirstOrThrow({
            where: { type: RoleEnum.employee },
          })
        ).uuid,
      },
    });

    const command = new AuthRegisterCommand(mockDto);

    await expect(handler.execute(command)).rejects.toThrow(BadRequestException);

    await expect(handler.execute(command)).rejects.toThrow(
      'Email already in use'
    );
  });
});
