import { randomUUID } from 'node:crypto';
import { prisma } from '@/core/lib/prisma';
import { AuditsModule } from '@/modules/audits/audits.module';
import { createIntegrationModule } from '@/test/setup/integration';
import { disconnectPrisma, resetDatabase } from '@/test/setup/prisma';
import { ListAuditsDto } from '../../dtos/list-audits.dto';
import { ListAuditsQuery } from './list-audits-query';
import { AuditsListHandler } from './list-audits.handler';

describe('AuditsListHandler (integration)', () => {
  let handler: AuditsListHandler;

  const mockAudit = {
    uuid: randomUUID(),
    entity: 'User',
    method: 'POST',
    url: '/api/users',
    userAgent: 'PostmanRuntime/7.29.0',
    userUuid: randomUUID(),
    newData: JSON.stringify({ name: 'New Name' }),
    oldData: JSON.stringify({ name: 'Old Name' }),
    ip: '127.0.0.1',
    createdAt: new Date(),
  };

  beforeAll(async () => {
    const module = await createIntegrationModule({
      imports: [AuditsModule],
    });

    handler = module.get<AuditsListHandler>(AuditsListHandler);
  });

  beforeEach(async () => {
    await resetDatabase();

    await prisma.user.create({
      data: {
        uuid: mockAudit.userUuid,
        name: 'User Test',
        email: 'user@test.com',
        password: 'hashed-password',
        createdAt: new Date(),
      },
    });

    await prisma.audit.create({ data: mockAudit });
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  it('should return paginated audits list', async () => {
    const query = new ListAuditsQuery(1, 10, 'user');

    const result = await handler.execute(query);

    expect(result).toEqual<ListAuditsDto>({
      data: [
        {
          uuid: mockAudit.uuid,
          entity: mockAudit.entity,
          method: mockAudit.method,
          url: mockAudit.url,
          userAgent: mockAudit.userAgent,
          userUuid: mockAudit.userUuid,
          newData: mockAudit.newData,
          oldData: mockAudit.oldData,
          ip: mockAudit.ip,
          createdAt: mockAudit.createdAt,
        },
      ],
      actualPage: 1,
      totalPages: 1,
      total: 1,
    });
  });

  it('should return empty data when no audits found', async () => {
    await resetDatabase();

    const query = new ListAuditsQuery(1, 10);

    const result = await handler.execute(query);

    expect(result).toEqual<ListAuditsDto>({
      data: [],
      actualPage: 1,
      totalPages: 1,
      total: 0,
    });
  });
});
