import 'dotenv/config';
import path from 'node:path';
import { ConfigService } from '@nestjs/config';
import { defineConfig } from 'prisma/config';
import { buildDatabaseUrl } from './src/core/database/config/database.config';

const config = new ConfigService();

const databaseUrl = buildDatabaseUrl(config);

export default defineConfig({
  schema: path.join('prisma', 'schema.prisma'),

  migrations: {
    path: path.join('prisma', 'migrations'),
    seed: 'pnpm ts-node -r tsconfig-paths/register src/core/database/seeds',
  },

  datasource: {
    url: databaseUrl,
  },
});
