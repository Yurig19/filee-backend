import { config } from 'dotenv';

let isInitialized = false;

/**
 * Loads and normalizes environment variables for automated tests.
 * @returns The result of setupTestEnv.
 */
export const setupTestEnv = (): void => {
  if (isInitialized) {
    return;
  }

  process.env.NODE_ENV = 'test';

  config({ path: '.env.test.local', override: false });
  config({ path: '.env', override: false });

  process.env.JWT_SECRET ??= 'test-jwt-secret';
  process.env.CODE_SECRET ??= 'test-code-secret';
  process.env.STORAGE_DRIVER ??= 'local';
  process.env.UPLOAD_PATH ??= 'uploads-test';
  process.env.APP_URL ??= 'http://localhost:3000';
  process.env.MAIL_FROM ??= 'noreply@test.local';
  process.env.ADMIN_NAME ??= 'Test Admin';
  process.env.ADMIN_EMAIL ??= 'admin@test.local';
  process.env.ADMIN_PASSWORD ??= 'Test@123456';
  process.env.ENABLE_HTTPS = 'false';
  process.env.ENABLE_NGROK = 'false';
  process.env.RABBITMQ_RETRY_BASE_DELAY_MS ??= '0';

  isInitialized = true;
};
