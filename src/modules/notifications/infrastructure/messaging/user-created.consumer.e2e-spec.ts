import { prisma } from '@/core/lib/prisma';
import { USER_CREATED_EVENT } from '@/core/messaging/events';
import { RABBITMQ_DLX } from '@/core/messaging/rabbitmq-setup.service';
import { SendEmailService } from '@/modules/email-template/application/services/send-email.service';
import { NotificationsGateway } from '@/modules/notifications/infrastructure/realtime/notifications.gateway';
import { NotificationsModule } from '@/modules/notifications/notifications.module';
import { resetDatabase } from '@/test/setup/prisma';
import { setupTestEnv } from '@/test/setup/test-env';
import { INestApplication } from '@nestjs/common';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Test } from '@nestjs/testing';
import * as amqplib from 'amqplib';

const TEST_QUEUE = 'test.users.events.e2e';

const buildPayload = () => ({
  eventId: `evt-e2e-${Date.now()}`,
  eventType: 'user.created.v1' as const,
  eventVersion: 1,
  occurredAt: new Date().toISOString(),
  source: 'api-gateway' as const,
  correlationId: 'corr-e2e-1',
  causationId: null,
  userUuid: '550e8400-e29b-41d4-a716-446655440099',
  name: 'E2E User',
  email: 'e2e@example.com',
  role: null,
  roleUuid: '550e8400-e29b-41d4-a716-446655440098',
  createdAt: new Date().toISOString(),
});

async function pollForNotification(
  eventId: string,
  timeoutMs = 10000
): Promise<boolean> {
  const interval = 300;
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const found = await prisma.notification.findFirst({ where: { eventId } });
    if (found) return true;
    await new Promise((r) => setTimeout(r, interval));
  }
  return false;
}

describe('UserCreatedConsumer (messaging e2e)', () => {
  let app: INestApplication;
  let rabbitMqUrl: string;

  beforeAll(async () => {
    setupTestEnv();
    rabbitMqUrl =
      process.env.RABBITMQ_URL ?? 'amqp://guest:guest@localhost:5672';

    const moduleFixture = await Test.createTestingModule({
      imports: [NotificationsModule],
    })
      .overrideProvider(SendEmailService)
      .useValue({ sendTemplateEmail: jest.fn().mockResolvedValue(undefined) })
      .overrideProvider(NotificationsGateway)
      .useValue({
        broadcastUserCreated: jest.fn(),
        broadcastFileCreated: jest.fn(),
      })
      .compile();

    app = moduleFixture.createNestApplication();

    app.connectMicroservice<MicroserviceOptions>({
      transport: Transport.RMQ,
      options: {
        urls: [rabbitMqUrl],
        queue: TEST_QUEUE,
        queueOptions: {
          durable: true,
          arguments: { 'x-dead-letter-exchange': RABBITMQ_DLX.USERS },
        },
        noAck: false,
      },
    });

    await app.startAllMicroservices();
    await app.init();
    await resetDatabase();
  });

  afterAll(async () => {
    await app.close();
  });

  it('consumes a valid user.created.v1 message and persists a Notification', async () => {
    const payload = buildPayload();

    const connection = await amqplib.connect(rabbitMqUrl);
    const channel = await connection.createChannel();
    await channel.assertQueue(TEST_QUEUE, {
      durable: true,
      arguments: { 'x-dead-letter-exchange': RABBITMQ_DLX.USERS },
    });

    channel.sendToQueue(
      TEST_QUEUE,
      Buffer.from(
        JSON.stringify({ pattern: USER_CREATED_EVENT, data: payload })
      ),
      { contentType: 'application/json', headers: {} }
    );

    await channel.close();
    await connection.close();

    const found = await pollForNotification(payload.eventId);

    expect(found).toBe(true);

    const notification = await prisma.notification.findFirst({
      where: { eventId: payload.eventId },
    });
    expect(notification).toBeDefined();
    expect(notification?.userUuid).toBe(payload.userUuid);
    expect(notification?.title).toBe('Conta criada com sucesso');
  });

  it('does not create a duplicate Notification when the same eventId is consumed twice', async () => {
    const payload = buildPayload();

    const connection = await amqplib.connect(rabbitMqUrl);
    const channel = await connection.createChannel();
    await channel.assertQueue(TEST_QUEUE, {
      durable: true,
      arguments: { 'x-dead-letter-exchange': RABBITMQ_DLX.USERS },
    });

    const msg = Buffer.from(
      JSON.stringify({ pattern: USER_CREATED_EVENT, data: payload })
    );
    const opts = { contentType: 'application/json', headers: {} };

    channel.sendToQueue(TEST_QUEUE, msg, opts);
    channel.sendToQueue(TEST_QUEUE, msg, opts);

    await channel.close();
    await connection.close();

    await pollForNotification(payload.eventId);

    const count = await prisma.notification.count({
      where: { eventId: payload.eventId },
    });
    expect(count).toBe(1);
  });
});
