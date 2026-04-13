import { RoleEnum } from '@/core/enums/role.enum';
import { prisma } from '@/core/lib/prisma';
import { RolesModule } from '@/modules/roles/roles.module';
import { UserModule } from '@/modules/users/users.module';
import { createIntegrationModule } from '@/test/setup/integration';
import { disconnectPrisma, resetDatabase } from '@/test/setup/prisma';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { AuthModule } from '../../../auth.module';
import { AuthService } from '../../services/auth.service';
import { AuthLoginCommand } from './auth-login.command';
import { AuthLoginHandler } from './auth-login.handler';

describe('AuthLoginHandler (integration)', () => {
  let handler: AuthLoginHandler;

  const password = 'password123';

  const mockUser = {
    name: 'John Doe',
    email: 'john@example.com',
    password,
    role: RoleEnum.admin,
  };

  beforeAll(async () => {
    const module = await createIntegrationModule({
      imports: [AuthModule, UserModule, RolesModule],
      providers: [AuthService],
    });

    handler = module.get(AuthLoginHandler);
  });

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  it('should login user and return accessToken and user data', async () => {
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        name: mockUser.name,
        email: mockUser.email,
        password: hashedPassword,
        roles: {
          create: {
            name: mockUser.role,
            type: mockUser.role,
          },
        },
      },
      include: { roles: true },
    });

    const command = new AuthLoginCommand({
      email: mockUser.email,
      password,
    });

    const result = await handler.execute(command);

    expect(result.accessToken).toBeDefined();
    expect(typeof result.accessToken).toBe('string');

    expect(result.user).toMatchObject({
      name: mockUser.name,
      email: mockUser.email,
      role: mockUser.role,
    });

    expect(result.user.uuid).toBeDefined();
    expect(result.user.createdAt).toBeInstanceOf(Date);
  });

  it('should throw UnauthorizedException for invalid password', async () => {
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        name: mockUser.name,
        email: mockUser.email,
        password: hashedPassword,
      },
    });

    const command = new AuthLoginCommand({
      email: mockUser.email,
      password: 'wrong-password',
    });

    await expect(handler.execute(command)).rejects.toThrow(
      UnauthorizedException
    );

    await expect(handler.execute(command)).rejects.toThrow(
      'Invalid email or password'
    );
  });

  it('should throw UnauthorizedException for non-existing email', async () => {
    const command = new AuthLoginCommand({
      email: 'notfound@test.com',
      password,
    });

    await expect(handler.execute(command)).rejects.toThrow(
      UnauthorizedException
    );

    await expect(handler.execute(command)).rejects.toThrow(
      'Invalid email or password'
    );
  });

  it('should reject login for inactive users', async () => {
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        name: mockUser.name,
        email: mockUser.email,
        password: hashedPassword,
        status: 'INACTIVE',
        roles: {
          create: {
            name: mockUser.role,
            type: mockUser.role,
          },
        },
      },
    });

    const command = new AuthLoginCommand({
      email: mockUser.email,
      password,
    });

    await expect(handler.execute(command)).rejects.toThrow(
      UnauthorizedException
    );
  });

  it('should reject login for soft deleted users', async () => {
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.user.create({
      data: {
        name: mockUser.name,
        email: mockUser.email,
        password: hashedPassword,
        deletedAt: new Date(),
        roles: {
          create: {
            name: mockUser.role,
            type: mockUser.role,
          },
        },
      },
    });

    const command = new AuthLoginCommand({
      email: mockUser.email,
      password,
    });

    await expect(handler.execute(command)).rejects.toThrow(
      UnauthorizedException
    );
  });
});
