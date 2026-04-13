import { EnvSchema } from '@/core/config/env/env.schema';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqplib from 'amqplib';

export const RABBITMQ_DLX = {
  USERS: 'users.events.dlx',
  FILES: 'files.events.dlx',
} as const;

export const RABBITMQ_DLQ = {
  USERS: 'users.events.dlq',
  FILES: 'files.events.dlq',
} as const;

@Injectable()
export class RabbitmqSetupService implements OnModuleInit {
  private readonly logger = new Logger(RabbitmqSetupService.name);

  constructor(private readonly configService: ConfigService<EnvSchema>) {}

  async onModuleInit(): Promise<void> {
    const rabbitMqUrl = this.configService.getOrThrow<string>('RABBITMQ_URL');

    let connection: amqplib.ChannelModel | null = null;

    try {
      connection = await amqplib.connect(rabbitMqUrl);
      const channel = await connection.createChannel();

      await channel.assertExchange(RABBITMQ_DLX.USERS, 'fanout', {
        durable: true,
      });
      await channel.assertExchange(RABBITMQ_DLX.FILES, 'fanout', {
        durable: true,
      });

      await channel.assertQueue(RABBITMQ_DLQ.USERS, { durable: true });
      await channel.assertQueue(RABBITMQ_DLQ.FILES, { durable: true });

      await channel.bindQueue(RABBITMQ_DLQ.USERS, RABBITMQ_DLX.USERS, '');
      await channel.bindQueue(RABBITMQ_DLQ.FILES, RABBITMQ_DLX.FILES, '');

      await channel.close();
      this.logger.log('RabbitMQ DLX/DLQ topology asserted successfully.');
    } catch (error) {
      this.logger.error('Failed to assert RabbitMQ DLX/DLQ topology.', error);
    } finally {
      await connection?.close();
    }
  }
}
