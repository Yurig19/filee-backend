import { EnvSchema } from '@/core/config/env/env.schema';
import { ConfigService } from '@nestjs/config';

/**
 * Executes buildDatabaseUrl.
 * @param configService Input parameter for buildDatabaseUrl.
 * @returns The result of buildDatabaseUrl.
 */
export const buildDatabaseUrl = (
  configService: ConfigService<EnvSchema>
): string => {
  const user = configService.getOrThrow<string>('DB_USER');
  const password = configService.getOrThrow<string>('DB_PASSWORD');
  const host = configService.getOrThrow<string>('DB_HOST');
  const port = configService.getOrThrow<string>('DB_PORT');
  const database = configService.getOrThrow<string>('DB_NAME');
  const schema = configService.get<string>('DB_SCHEMA', 'public');

  return `postgresql://${user}:${password}@${host}:${port}/${database}?schema=${schema}`;
};
