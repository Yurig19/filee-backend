import { RABBITMQ_DLX } from '@/core/messaging/rabbitmq-setup.service';
import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger as PinoLogger } from 'nestjs-pino';
import { EnvSchema } from './core/config/env/env.schema';
import { NotificationsModule } from './modules/notifications/notifications.module';

async function bootstrapNotifications() {
  const logger = new Logger('NotificationsBootstrap');
  const app = await NestFactory.create(NotificationsModule, {
    bufferLogs: true,
  });
  app.useLogger(app.get(PinoLogger));
  const configService = app.get(ConfigService<EnvSchema>);

  const rabbitMqUrl = configService.getOrThrow<string>('RABBITMQ_URL');
  const rabbitMqUsersQueue = configService.get<string>(
    'RABBITMQ_USERS_QUEUE',
    'users.events'
  );
  const rabbitMqFilesQueue = configService.get<string>(
    'RABBITMQ_FILES_QUEUE',
    'files.events'
  );
  const notificationsPort = configService.get<number>(
    'NOTIFICATIONS_PORT',
    8090
  );

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [rabbitMqUrl],
      queue: rabbitMqUsersQueue,
      queueOptions: {
        durable: true,
        arguments: { 'x-dead-letter-exchange': RABBITMQ_DLX.USERS },
      },
      noAck: false,
    },
  });

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.RMQ,
    options: {
      urls: [rabbitMqUrl],
      queue: rabbitMqFilesQueue,
      queueOptions: {
        durable: true,
        arguments: { 'x-dead-letter-exchange': RABBITMQ_DLX.FILES },
      },
      noAck: false,
    },
  });

  await app.startAllMicroservices();
  await app.listen(notificationsPort);

  const line = '─'.repeat(60);
  logger.log(line);
  logger.log(
    `🔌  WebSocket        → ws://localhost:${notificationsPort}/notifications`
  );
  logger.log(`📨  Queue (users)    → ${rabbitMqUsersQueue}`);
  logger.log(`📨  Queue (files)    → ${rabbitMqFilesQueue}`);
  logger.log(`🐰  RabbitMQ         → ${rabbitMqUrl}`);
  logger.log(line);
}

bootstrapNotifications();
