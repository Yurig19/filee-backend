import { randomUUID } from 'node:crypto';
import { HttpStatusCodeEnum } from '@/core/enums/errors/statusCodeErrors.enum';
import { RoleEnum } from '@/core/enums/role.enum';
import { prisma } from '@/core/lib/prisma';
import { RolesModule } from '@/modules/roles/roles.module';
import { createIntegrationModule } from '@/test/setup/integration';
import { disconnectPrisma, resetDatabase } from '@/test/setup/prisma';
import { NotFoundException } from '@nestjs/common';
import { UserModule } from '../../../users.module';
import { DeleteUserCommand } from './delete-user.command';
import { DeleteUserHandler } from './delete-user.handler';

describe('DeleteUserHandler (integration)', () => {
  let handler: DeleteUserHandler;

  let existingUserUuid: string;

  beforeAll(async () => {
    const module = await createIntegrationModule({
      imports: [UserModule, RolesModule],
    });

    handler = module.get(DeleteUserHandler);
  });

  beforeEach(async () => {
    await resetDatabase();

    const role = await prisma.role.create({
      data: {
        name: RoleEnum.admin,
        type: RoleEnum.admin,
        createdAt: new Date(),
      },
    });

    const user = await prisma.user.create({
      data: {
        name: 'User Test',
        email: 'usertest@example.com',
        password: 'hashed',
        roleUuid: role.uuid,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    existingUserUuid = user.uuid;
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  it('should delete user successfully when uuid exists', async () => {
    const result = await handler.execute(
      new DeleteUserCommand(existingUserUuid)
    );

    expect(result).toEqual({
      success: true,
      statusCode: HttpStatusCodeEnum.OK,
      message: 'User successfully deleted',
    });

    const userInDb = await prisma.user.findUnique({
      where: { uuid: existingUserUuid },
    });
    expect(userInDb?.deletedAt).toBeInstanceOf(Date);
  });

  it('should throw NotFoundException when uuid does not exist', async () => {
    await expect(
      handler.execute(new DeleteUserCommand(randomUUID()))
    ).rejects.toThrow(NotFoundException);

    await expect(
      handler.execute(new DeleteUserCommand(randomUUID()))
    ).rejects.toThrow('User not found');
  });

});
