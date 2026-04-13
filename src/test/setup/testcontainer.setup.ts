import { execFileSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import * as path from 'node:path';
import { PostgreSqlContainer } from '@testcontainers/postgresql';

type TestContainerState = {
  containerId: string;
  host: string;
  port: number;
  database: string;
  username: string;
  password: string;
  databaseUrl: string;
};

const statePath = path.join(
  process.cwd(),
  '.tmp',
  'testcontainers',
  'postgres.json'
);

export default async function setupTestContainer(): Promise<void> {
  const container = await new PostgreSqlContainer('postgres:16-alpine')
    .withDatabase('template_test')
    .withUsername('admin')
    .withPassword('admin')
    .start();

  const state: TestContainerState = {
    containerId: container.getId(),
    host: container.getHost(),
    port: container.getPort(),
    database: container.getDatabase(),
    username: container.getUsername(),
    password: container.getPassword(),
    databaseUrl: container.getConnectionUri(),
  };

  process.env.NODE_ENV = 'test';
  process.env.DB_HOST = state.host;
  process.env.DB_PORT = String(state.port);
  process.env.DB_NAME = state.database;
  process.env.DB_USER = state.username;
  process.env.DB_PASSWORD = state.password;
  process.env.DB_SCHEMA = 'public';
  process.env.DATABASE_URL = state.databaseUrl;
  process.env.EVENTS_PUBLISH_REQUIRED = 'false';

  mkdirSync(path.dirname(statePath), { recursive: true });
  writeFileSync(statePath, JSON.stringify(state, null, 2));

  execFileSync(
    process.execPath,
    [
      path.join(process.cwd(), 'node_modules', 'prisma', 'build', 'index.js'),
      'migrate',
      'deploy',
    ],
    {
      stdio: 'inherit',
      env: process.env,
    }
  );
}
