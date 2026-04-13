import { randomUUID } from 'node:crypto';
import { RoleEnum } from '@/core/enums/role.enum';
import { prisma } from '@/core/lib/prisma';
import { RolesModule } from '@/modules/roles/roles.module';
import { UserModule } from '@/modules/users/users.module';
import { createIntegrationModule } from '@/test/setup/integration';
import { disconnectPrisma, resetDatabase } from '@/test/setup/prisma';
import { NotFoundException } from '@nestjs/common';
import { UserByUuidHandler } from './user-by-uuid.handler';
import { UserByUuidQuery } from './user-by-uuid.query';

describe('UserByUuidHandler (integration)', () => {
  let handler: UserByUuidHandler;
  let roleUuid: string;

  beforeAll(async () => {
    const module = await createIntegrationModule({
      imports: [UserModule, RolesModule],
    });

    handler = module.get<UserByUuidHandler>(UserByUuidHandler);
  });

  beforeEach(async () => {
    await resetDatabase();

    roleUuid = randomUUID();
    await prisma.role.create({
      data: {
        uuid: roleUuid,
        type: RoleEnum.manager,
        name: 'manager',
        createdAt: new Date(),
      },
    });
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  it('should return user data when found', async () => {
    const createdUser = await prisma.user.create({
      data: {
        uuid: randomUUID(),
        name: 'Jane Doe',
        email: `jane-${Date.now()}@example.com`,
        password: 'hashedpassword',
        roleUuid,
        createdAt: new Date(),
      },
    });

    const query = new UserByUuidQuery(createdUser.uuid);
    const result = await handler.execute(query);

    expect(result).toMatchObject({
      uuid: createdUser.uuid,
      name: createdUser.name,
      email: createdUser.email,
      role: RoleEnum.manager,
      createdAt: createdUser.createdAt,
      updatedAt: createdUser.updatedAt,
      deletedAt: createdUser.deletedAt,
    });
  });

  it('should throw NotFoundException when user is not found', async () => {
    const nonExistentUuid = 'non-existent-uuid';

    await expect(
      handler.execute(new UserByUuidQuery(nonExistentUuid))
    ).rejects.toThrow(NotFoundException);

    await expect(
      handler.execute(new UserByUuidQuery(nonExistentUuid))
    ).rejects.toThrow('User not found.');
  });
});
