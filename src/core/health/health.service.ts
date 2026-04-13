import { EnvSchema } from '@/core/config/env/env.schema';
import { prisma } from '@/core/lib/prisma';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as amqplib from 'amqplib';
import Redis from 'ioredis';

@Injectable()
export class HealthService {
  constructor(private readonly configService: ConfigService<EnvSchema>) {}

  async checkDatabase(): Promise<boolean> {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return true;
    } catch {
      return false;
    }
  }

  async checkRabbitMq(): Promise<boolean> {
    const rabbitMqUrl = this.configService.get<string>('RABBITMQ_URL');

    if (!rabbitMqUrl) {
      return false;
    }

    let connection: amqplib.ChannelModel | null = null;

    try {
      connection = (await Promise.race([
        amqplib.connect(rabbitMqUrl),
        new Promise((_, reject) => {
          setTimeout(() => reject(new Error('RabbitMQ check timed out')), 3000);
        }),
      ])) as amqplib.ChannelModel;

      await connection?.close();
      return true;
    } catch {
      return false;
    }
  }

  async checkRedis(): Promise<boolean> {
    const redisUrl = this.configService.get<string>('REDIS_URL');

    if (!redisUrl) {
      return true;
    }

    const redis = new Redis(redisUrl, {
      connectTimeout: 3000,
      lazyConnect: true,
      maxRetriesPerRequest: 0,
    });

    try {
      await redis.ping();
      return true;
    } catch {
      return false;
    } finally {
      redis.disconnect();
    }
  }

  async readiness(): Promise<{
    database: boolean;
    rabbitmq: boolean;
    redis: boolean;
    ready: boolean;
  }> {
    const rabbitMqUrl = this.configService.get<string>('RABBITMQ_URL');
    const redisUrl = this.configService.get<string>('REDIS_URL');

    const messagingRequired =
      this.configService.get<boolean>('EVENTS_PUBLISH_REQUIRED') !== false &&
      Boolean(rabbitMqUrl);

    const [database, rabbitmq, redis] = await Promise.all([
      this.checkDatabase(),
      this.checkRabbitMq(),
      this.checkRedis(),
    ]);

    return {
      database,
      rabbitmq,
      redis,
      ready:
        database && (!messagingRequired || rabbitmq) && (!redisUrl || redis),
    };
  }
}
