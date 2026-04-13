import { RoleEnum } from '@/core/enums/role.enum';
import { prisma } from '@/core/lib/prisma';
import { RolesModule } from '@/modules/roles/roles.module';
import { UserModule } from '@/modules/users/users.module';
import { createIntegrationModule } from '@/test/setup/integration';
import { disconnectPrisma, resetDatabase } from '@/test/setup/prisma';
import { NotFoundException } from '@nestjs/common';
import { UpdateUserDto } from '../../dtos/update-user.dto';
import { UpdateUserCommand } from './update-user.command';
import { UpdateUserHandler } from './update-user.handler';

describe('UpdateUserHandler (integration)', () => {
  let handler: UpdateUserHandler;
  let createdUserUuid: string;

  beforeAll(async () => {
    const module = await createIntegrationModule({
      imports: [UserModule, RolesModule],
    });

    handler = module.get<UpdateUserHandler>(UpdateUserHandler);
  });

  beforeEach(async () => {
    await resetDatabase();

    const employeeRole = await prisma.role.create({
      data: { type: RoleEnum.employee, name: 'Employee' },
    });

    await prisma.role.create({
      data: { type: RoleEnum.admin, name: 'Admin' },
    });

    const user = await prisma.user.create({
      data: {
        name: 'Initial User',
        email: 'initial@example.com',
        password: 'oldpassword',
        roleUuid: employeeRole.uuid,
      },
    });

    createdUserUuid = user.uuid;
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  it('should update user successfully and return updated data', async () => {
    const updateUserDto: UpdateUserDto = {
      name: 'Updated Name',
      email: 'updated@example.com',
      password: 'newpassword123',
      role: RoleEnum.admin,
    };

    const result = await handler.execute(
      new UpdateUserCommand(createdUserUuid, updateUserDto)
    );

    expect(result.name).toBe(updateUserDto.name);
    expect(result.email).toBe('initial@example.com');
    expect(result.role).toBe(RoleEnum.admin);

    const updatedDbUser = await prisma.user.findUnique({
      where: { uuid: createdUserUuid },
    });
    if (!updatedDbUser) {
      throw new Error('Expected updated user to exist in database.');
    }
    expect(updatedDbUser.name).toBe(updateUserDto.name);
    expect(updatedDbUser.email).toBe('initial@example.com');
  });

  it('should throw NotFoundException if user does not exist', async () => {
    await resetDatabase();

    const updateUserDto: UpdateUserDto = {
      name: 'Non existent',
      email: 'nope@example.com',
      password: 'pass123',
      role: RoleEnum.admin,
    };

    await expect(
      handler.execute(new UpdateUserCommand(createdUserUuid, updateUserDto))
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
