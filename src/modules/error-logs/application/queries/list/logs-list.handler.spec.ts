import { randomUUID } from 'node:crypto';
import { prisma } from '@/core/lib/prisma';
import { LogsModule } from '@/modules/error-logs/logs.module';
import { createIntegrationModule } from '@/test/setup/integration';
import { disconnectPrisma, resetDatabase } from '@/test/setup/prisma';
import { ListLogsDto } from '../../dtos/list-logs.dto';
import { LogsListHandler } from './logs-list.handler';
import { LogsListQuery } from './logs-list.query';

describe('LogsListHandler (integration)', () => {
  let handler: LogsListHandler;

  const mockLog = {
    uuid: randomUUID(),
    error: 'Unauthorized access',
    statusCode: 401,
    statusText: 'UNAUTHORIZED',
    method: 'GET',
    path: '/orders',
    ip: '127.0.0.1',
    userAgent: 'jest-test',
    createdAt: new Date(),
  };

  beforeAll(async () => {
    const module = await createIntegrationModule({
      imports: [LogsModule],
    });

    handler = module.get<LogsListHandler>(LogsListHandler);
  });

  beforeEach(async () => {
    await resetDatabase();
    await prisma.errorLog.create({ data: mockLog });
  });

  afterAll(async () => {
    await disconnectPrisma();
  });

  it('should return paginated logs list', async () => {
    const query = new LogsListQuery(1, 10, 'Unauthorized');

    const result = await handler.execute(query);

    expect(result).toEqual<ListLogsDto>({
      data: [
        {
          uuid: mockLog.uuid,
          error: mockLog.error,
          statusCode: mockLog.statusCode,
          statusText: mockLog.statusText,
          method: mockLog.method,
          path: mockLog.path,
          ip: mockLog.ip,
          userAgent: mockLog.userAgent,
          createdAt: mockLog.createdAt,
        },
      ],
      actualPage: 1,
      totalPages: 1,
      total: 1,
    });
  });

  it('should return empty data when no logs found', async () => {
    await resetDatabase();

    const query = new LogsListQuery(1, 10);

    const result = await handler.execute(query);

    expect(result).toEqual<ListLogsDto>({
      data: [],
      actualPage: 1,
      totalPages: 1,
      total: 0,
    });
  });
});
