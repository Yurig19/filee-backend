import { randomUUID } from 'node:crypto';
import { RoleEnum } from '@/core/enums/role.enum';
import { prisma } from '@/core/lib/prisma';
import { RolesModule } from '@/modules/roles/roles.module';
import { UserModule } from '@/modules/users/users.module';
import { createIntegrationModule } from '@/test/setup/integration';
import { disconnectPrisma, resetDatabase } from '@/test/setup/prisma';
import { ListUserDto } from '../../dtos/list-user.dto';
import { ListUserHandler } from './list-user.handler';
import { ListUsersQuery } from './list-user.query';

describe('ListUserHandler (integration)', () => {
  let handler: ListUserHandler;

  const mockUser = {
    uuid: randomUUID(),
    name: 'John Doe',
    email: 'john@example.com',
    password: 'hashed-pass',
    createdAt: new Date(),
    updatedAt: new Date(),
    deletedAt: null,
  };

  beforeAll(async () => {
    const module = await createIntegrationModule({
      imports: [UserModule, RolesModule],
    });

    handler = module.get<ListUserHandler>(ListUserHandler);
  });

  beforeEach(async () => {
    await resetDatabase();

    const role = await prisma.role.create({
      data: { uuid: randomUUID(), name: 'Employee', type: RoleEnum.employee },
    });

    await prisma.user.create({
      data: {
        ...mockUser,
        roleUuid: role.uuid,
      },
    });
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  it('should return paginated users list', async () => {
    const role = await prisma.role.create({
      data: { uuid: randomUUID(), name: 'Admin', type: RoleEnum.admin },
    });

    const user = await prisma.user.create({
      data: {
        uuid: randomUUID(),
        name: 'Jane Smith',
        email: 'jane@example.com',
        password: 'secure-pass',
        roleUuid: role.uuid,
        createdAt: new Date(),
      },
    });

    const query = new ListUsersQuery(1, 10, 'jane');

    const result = await handler.execute(query);

    expect(result).toEqual<ListUserDto>({
      data: [
        {
          uuid: user.uuid,
          name: user.name ?? '',
          email: user.email ?? '',
          role: role.type ?? undefined,
          roleUuid: role.uuid,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
          deletedAt: user.deletedAt,
        },
      ],
      actualPage: 1,
      totalPages: 1,
      total: 1,
    });
  });

  it('should return empty data when no users found', async () => {
    await prisma.user.deleteMany();

    const query = new ListUsersQuery(1, 10);

    const result = await handler.execute(query);

    expect(result).toEqual<ListUserDto>({
      data: [],
      actualPage: 1,
      totalPages: 1,
      total: 0,
    });
  });
});
