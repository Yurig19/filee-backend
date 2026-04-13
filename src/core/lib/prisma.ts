import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from 'generated/prisma/client';
import { EnvSchema } from '../config/env/env.schema';
import { buildDatabaseUrl } from '../database/config/database.config';

const config = new ConfigService<EnvSchema>();

const connectionString = buildDatabaseUrl(config);

const adapter = new PrismaPg({ connectionString });
const prisma = new PrismaClient({ adapter });

export { prisma };
