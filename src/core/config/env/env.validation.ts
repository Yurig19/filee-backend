import { Logger } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ValidationError, validateSync } from 'class-validator';
import { EnvSchema } from './env.schema';

const logger = new Logger('EnvValidation');
const BOOLEAN_KEYS = [
  'SMTP_SECURE',
  'ENABLE_HTTPS',
  'ENABLE_NGROK',
  'RABBITMQ_REQUEUE_ON_ERROR',
  'EVENTS_PUBLISH_REQUIRED',
] as const;

const normalizeBooleanStrings = (config: Record<string, unknown>) => {
  const normalized = { ...config };

  for (const key of BOOLEAN_KEYS) {
    const value = normalized[key];

    if (typeof value === 'string') {
      const lower = value.trim().toLowerCase();

      if (lower === 'true') normalized[key] = true;
      if (lower === 'false') normalized[key] = false;
    }
  }

  return normalized;
};

/**
 * Executes formatErrors.
 * @param errors Input parameter for formatErrors.
 * @returns The result of formatErrors.
 */
const formatErrors = (errors: ValidationError[]) => {
  return errors.flatMap((error) => {
    if (!error.constraints) return [];

    return Object.values(error.constraints).map(
      (message) => `• ${error.property}: ${message}`
    );
  });
};

/**
 * Executes validateEnv.
 * @param config Input parameter for validateEnv.
 * @returns The result of validateEnv.
 */
export const validateEnv = (config: Record<string, unknown>) => {
  const normalizedConfig = normalizeBooleanStrings(config);

  const validatedConfig = plainToInstance(EnvSchema, normalizedConfig, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validatedConfig, {
    skipMissingProperties: false,
  });

  if (errors.length > 0) {
    const messages = formatErrors(errors);

    logger.error(
      `❌ Invalid environment configuration:\n${messages.join('\n')}`
    );

    throw new Error('Environment validation failed');
  }

  logger.log('✅ Environment variables successfully validated');

  return validatedConfig;
};
