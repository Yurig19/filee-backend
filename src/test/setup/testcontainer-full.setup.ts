import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import * as path from 'node:path';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import { GenericContainer, Wait } from 'testcontainers';

type FullContainerState = {
  postgresContainerId: string;
  rabbitmqContainerId: string;
  databaseUrl: string;
  rabbitmqUrl: string;
};

const statePath = path.join(
  process.cwd(),
  '.tmp',
  'testcontainers',
  'full.json'
);

export default async function setupFullContainers(): Promise<void> {
  const [postgres, rabbitmq] = await Promise.all([
    new PostgreSqlContainer('postgres:16-alpine')
      .withDatabase('template_test')
      .withUsername('admin')
      .withPassword('admin')
      .start(),

    new GenericContainer('rabbitmq:3-alpine')
      .withExposedPorts(5672)
      .withWaitStrategy(Wait.forListeningPorts())
      .start(),
  ]);

  const rabbitmqHost = rabbitmq.getHost();
  const rabbitmqPort = rabbitmq.getMappedPort(5672);
  const rabbitmqUrl = `amqp://guest:guest@${rabbitmqHost}:${rabbitmqPort}`;

  const state: FullContainerState = {
    postgresContainerId: postgres.getId(),
    rabbitmqContainerId: rabbitmq.getId(),
    databaseUrl: postgres.getConnectionUri(),
    rabbitmqUrl,
  };

  process.env.NODE_ENV = 'test';
  process.env.DB_HOST = postgres.getHost();
  process.env.DB_PORT = String(postgres.getPort());
  process.env.DB_NAME = postgres.getDatabase();
  process.env.DB_USER = postgres.getUsername();
  process.env.DB_PASSWORD = postgres.getPassword();
  process.env.DB_SCHEMA = 'public';
  process.env.DATABASE_URL = postgres.getConnectionUri();
  process.env.RABBITMQ_URL = rabbitmqUrl;
  process.env.EVENTS_PUBLISH_REQUIRED = 'false';
  process.env.RABBITMQ_RETRY_BASE_DELAY_MS = '0';

  mkdirSync(path.dirname(statePath), { recursive: true });
  writeFileSync(statePath, JSON.stringify(state, null, 2));

  execFileSync(
    process.execPath,
    [
      path.join(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js'),
      'migrate',
      'deploy',
    ],
    { stdio: 'inherit', env: process.env }
  );
}
