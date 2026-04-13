import { ConfigModule } from '@nestjs/config';
import { validateEnv } from './env.validation';

const envFilePath =
  process.env.NODE_ENV === 'test' ? ['.env.test.local', '.env'] : '.env';

export const AppConfigModule = ConfigModule.forRoot({
  isGlobal: true,
  envFilePath,
  validate: validateEnv,
});
