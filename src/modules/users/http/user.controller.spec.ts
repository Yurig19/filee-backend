import { RoleEnum } from '@/core/enums/role.enum';
import { prisma } from '@/core/lib/prisma';
import { createRole } from '@/test/e2e/factories/role';
import { createUser } from '@/test/e2e/factories/user';
import { loginAndGetToken } from '@/test/e2e/setup/auth';
import { resetDatabase } from '@/test/e2e/setup/database';
import { createE2EApp } from '@/test/e2e/setup/e2e.app';
import { setupTestEnv } from '@/test/e2e/setup/e2e.setup';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { CreateUserDto } from '../application/dtos/create-user.dto';
import { ReadUserListDto } from '../application/dtos/list-user.dto';
import { UpdateUserDto } from '../application/dtos/update-user.dto';

describe('UsersController (e2e)', () => {
  let app: INestApplication;
  let adminAccessToken: string;
  let restrictedEmployeeAccessToken: string;
  let testUserUuid: string;

  beforeAll(async () => {
    setupTestEnv();
    app = await createE2EApp();

    await resetDatabase();
    await createRole(RoleEnum.admin);
    await createRole(RoleEnum.employee);

    const adminUser = await createUser(RoleEnum.admin, {
      email: 'admin@example.com',
      password: 'Admin@Test123',
    });

    const user = await createUser(RoleEnum.employee, {
      email: 'testuser@example.com',
      password: 'Test@123456',
    });
    const restrictedEmployee = await createUser(RoleEnum.employee, {
      email: 'employee-rbac@example.com',
      password: 'Employee@Test123',
    });

    testUserUuid = user.uuid;
    adminAccessToken = await loginAndGetToken(
      app,
      adminUser.email ?? '',
      'Admin@Test123'
    );
    restrictedEmployeeAccessToken = await loginAndGetToken(
      app,
      restrictedEmployee.email ?? '',
      'Employee@Test123'
    );
  });

  afterAll(async () => {
    await resetDatabase();
    await prisma.$disconnect();
    await app.close();
  });

  it('should create a new user', async () => {
    const dto: CreateUserDto = {
      name: 'New User',
      email: 'newuser@example.com',
      password: 'new@Password123',
      role: RoleEnum.employee,
    };

    const response = await request(app.getHttpServer())
      .post('/users/create')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .send(dto)
      .expect(201);

    expect(response.body).toMatchObject({
      name: dto.name,
      email: dto.email,
    });

    expect(response.body).toHaveProperty('uuid');
  });

  it('should get user by uuid', async () => {
    const response = await request(app.getHttpServer())
      .get('/users/find-by-uuid')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .query({ uuid: testUserUuid })
      .expect(200);

    expect(response.body).toMatchObject({
      uuid: testUserUuid,
      name: 'Test User',
    });
  });

  it('should list users with pagination', async () => {
    const response = await request(app.getHttpServer())
      .get('/users/list')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .query({ page: 1, dataPerPage: 10 })
      .expect(200);

    expect(response.body).toHaveProperty('data');
    expect(response.body).toHaveProperty('total');
    expect(response.body).toHaveProperty('actualPage');
    expect(response.body).toHaveProperty('totalPages');

    expect(
      response.body.data.some(
        (user: ReadUserListDto) => user.uuid === testUserUuid
      )
    ).toBe(true);
  });

  it('should list users with search', async () => {
    const response = await request(app.getHttpServer())
      .get('/users/list')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .query({
        page: 1,
        dataPerPage: 10,
        search: 'Test User',
      })
      .expect(200);

    expect(
      response.body.data.some(
        (user: ReadUserListDto) => user.name === 'Test User'
      )
    ).toBe(true);
  });

  it('should update a user', async () => {
    const dto: UpdateUserDto = {
      name: 'Updated User',
      email: 'updateduser@example.com',
      password: 'updated@Password123',
      role: RoleEnum.employee,
    };

    const response = await request(app.getHttpServer())
      .put('/users/update')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .query({ uuid: testUserUuid })
      .send(dto)
      .expect(200);

    expect(response.body).toMatchObject({
      uuid: testUserUuid,
      name: dto.name,
      email: 'testuser@example.com',
    });
  });

  it('should delete a user', async () => {
    const response = await request(app.getHttpServer())
      .delete('/users/delete')
      .set('Authorization', `Bearer ${adminAccessToken}`)
      .query({ uuid: testUserUuid })
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      statusCode: 200,
      message: 'User successfully deleted',
    });

    const user = await prisma.user.findUnique({
      where: { uuid: testUserUuid },
    });

    const deletedAt = user ? user.deletedAt : null;
    expect(deletedAt).toBeTruthy();
  });

  it('should forbid non-admin user management access', async () => {
    await request(app.getHttpServer())
      .get('/users/list')
      .set('Authorization', `Bearer ${restrictedEmployeeAccessToken}`)
      .query({ page: 1, dataPerPage: 10 })
      .expect(403);
  });
});
