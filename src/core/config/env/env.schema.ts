import { EnvironmentEnum } from '@/core/enums/environment.enum';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  ValidateIf,
} from 'class-validator';

const toBoolean = ({ value }: { value: unknown }): boolean | undefined => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (typeof value === 'boolean') {
    return value;
  }

  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();

    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }

  return value as boolean;
};

export class EnvSchema {
  // ======================
  // ENV
  // ======================
  @IsEnum(EnvironmentEnum, {
    message:
      'NODE_ENV must be one of: development, production, test, homologation.',
  })
  @IsNotEmpty({ message: 'NODE_ENV is required.' })
  NODE_ENV: EnvironmentEnum;

  // ======================
  // APP
  // ======================
  @IsOptional()
  @IsString({ message: 'PORT must be a string.' })
  PORT?: string;

  @IsOptional()
  @IsString({ message: 'NOTIFICATIONS_PORT must be a string.' })
  NOTIFICATIONS_PORT?: string;

  @IsOptional()
  @IsString({ message: 'API_VERSION must be a string.' })
  API_VERSION?: string;

  @IsOptional()
  @IsString({ message: 'APP_URL must be a string.' })
  APP_URL?: string;

  @IsOptional()
  @IsString({ message: 'FRONTEND_URL must be a string.' })
  FRONTEND_URL?: string;

  @IsOptional()
  @IsString({ message: 'CORS_ALLOWED_ORIGINS must be a string.' })
  CORS_ALLOWED_ORIGINS?: string;

  // ======================
  // DATABASE
  // ======================
  @IsString({ message: 'DB_HOST must be a string.' })
  @IsNotEmpty({ message: 'DB_HOST is required.' })
  DB_HOST: string;

  @IsString({ message: 'DB_PORT must be a string.' })
  @IsNotEmpty({ message: 'DB_PORT is required.' })
  DB_PORT: string;

  @IsString({ message: 'DB_USER must be a string.' })
  @IsNotEmpty({ message: 'DB_USER is required.' })
  DB_USER: string;

  @IsString({ message: 'DB_PASSWORD must be a string.' })
  @IsNotEmpty({ message: 'DB_PASSWORD is required.' })
  DB_PASSWORD: string;

  @IsString({ message: 'DB_NAME must be a string.' })
  @IsNotEmpty({ message: 'DB_NAME is required.' })
  DB_NAME: string;

  @IsOptional()
  @IsString({ message: 'DB_SCHEMA must be a string.' })
  DB_SCHEMA?: string;

  // ======================
  // SECURITY
  // ======================
  @IsString({ message: 'JWT_SECRET must be a string.' })
  @IsNotEmpty({ message: 'JWT_SECRET is required.' })
  JWT_SECRET: string;

  @IsString({ message: 'CODE_SECRET must be a string.' })
  @IsNotEmpty({ message: 'CODE_SECRET is required.' })
  CODE_SECRET: string;

  // ======================
  // STORAGE
  // ======================
  @IsEnum(['local', 's3'], {
    message: 'STORAGE_DRIVER must be either "local" or "s3".',
  })
  @IsNotEmpty({ message: 'STORAGE_DRIVER is required.' })
  STORAGE_DRIVER: 'local' | 's3';

  @ValidateIf((o) => o.STORAGE_DRIVER === 'local')
  @IsString({ message: 'UPLOAD_PATH must be a string.' })
  @IsNotEmpty({ message: 'UPLOAD_PATH is required when using local storage.' })
  UPLOAD_PATH?: string;

  @ValidateIf((o) => o.STORAGE_DRIVER === 's3')
  @IsString({ message: 'AWS_ACCESS_KEY_ID must be a string.' })
  @IsNotEmpty({
    message: 'AWS_ACCESS_KEY_ID is required when using S3 storage.',
  })
  AWS_ACCESS_KEY_ID?: string;

  @ValidateIf((o) => o.STORAGE_DRIVER === 's3')
  @IsString({ message: 'AWS_SECRET_ACCESS_KEY must be a string.' })
  @IsNotEmpty({
    message: 'AWS_SECRET_ACCESS_KEY is required when using S3 storage.',
  })
  AWS_SECRET_ACCESS_KEY?: string;

  @ValidateIf((o) => o.STORAGE_DRIVER === 's3')
  @IsString({ message: 'AWS_REGION must be a string.' })
  @IsNotEmpty({ message: 'AWS_REGION is required when using S3 storage.' })
  AWS_REGION?: string;

  @ValidateIf((o) => o.STORAGE_DRIVER === 's3')
  @IsString({ message: 'AWS_S3_BUCKET must be a string.' })
  @IsNotEmpty({ message: 'AWS_S3_BUCKET is required when using S3 storage.' })
  AWS_S3_BUCKET?: string;

  @ValidateIf((o) => o.STORAGE_DRIVER === 's3')
  @IsOptional()
  @IsString({ message: 'AWS_ENDPOINT must be a string.' })
  AWS_ENDPOINT?: string;

  // ======================
  // EMAIL/SMTP
  // ======================
  @IsOptional()
  @IsString({ message: 'MAIL_FROM must be a string.' })
  MAIL_FROM?: string;

  @IsOptional()
  @IsString({ message: 'MAIL_MESSAGE_CONTACTUS must be a string.' })
  MAIL_MESSAGE_CONTACTUS?: string;

  @IsOptional()
  @IsString({ message: 'SMTP_HOST must be a string.' })
  SMTP_HOST?: string;

  @IsOptional()
  @IsString({ message: 'SMTP_PORT must be a string.' })
  SMTP_PORT?: string;

  @IsOptional()
  @IsString({ message: 'SMTP_USER must be a string.' })
  SMTP_USER?: string;

  @IsOptional()
  @IsString({ message: 'SMTP_PASS must be a string.' })
  SMTP_PASS?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean({ message: 'SMTP_SECURE must be a boolean.' })
  SMTP_SECURE?: boolean;

  // ======================
  // ADMIN CREDENTIALS
  // ======================
  @IsOptional()
  @IsString({ message: 'ADMIN_NAME must be a string.' })
  ADMIN_NAME?: string;

  @IsOptional()
  @IsString({ message: 'ADMIN_EMAIL must be a string.' })
  ADMIN_EMAIL?: string;

  @IsOptional()
  @IsString({ message: 'ADMIN_PASSWORD must be a string.' })
  ADMIN_PASSWORD?: string;

  // ======================
  // FLAGS
  // ======================
  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean({ message: 'ENABLE_HTTPS must be a boolean.' })
  ENABLE_HTTPS?: boolean;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean({ message: 'ENABLE_NGROK must be a boolean.' })
  ENABLE_NGROK?: boolean;

  @ValidateIf((o) => o.ENABLE_HTTPS === true)
  @IsString({ message: 'HTTPS_KEY_PATH must be a string.' })
  @IsNotEmpty({ message: 'HTTPS_KEY_PATH is required when HTTPS is enabled.' })
  HTTPS_KEY_PATH?: string;

  @ValidateIf((o) => o.ENABLE_HTTPS === true)
  @IsString({ message: 'HTTPS_CERT_PATH must be a string.' })
  @IsNotEmpty({ message: 'HTTPS_CERT_PATH is required when HTTPS is enabled.' })
  HTTPS_CERT_PATH?: string;

  @ValidateIf((o) => o.ENABLE_NGROK === true)
  @IsString({ message: 'NGROK_AUTHTOKEN must be a string.' })
  @IsNotEmpty({ message: 'NGROK_AUTHTOKEN is required when Ngrok is enabled.' })
  NGROK_AUTHTOKEN?: string;

  // ======================
  // OBSERVABILITY
  // ======================
  @IsOptional()
  @IsString({ message: 'METRICS_ALLOWED_IPS must be a string.' })
  METRICS_ALLOWED_IPS?: string;

  // ======================
  // CACHE (REDIS)
  // ======================
  @IsOptional()
  @IsString({ message: 'REDIS_URL must be a string.' })
  REDIS_URL?: string;

  // ======================
  // MESSAGING (RABBITMQ)
  // ======================
  @IsOptional()
  @IsString({ message: 'RABBITMQ_URL must be a string.' })
  RABBITMQ_URL?: string;

  @IsOptional()
  @IsString({ message: 'RABBITMQ_USERS_QUEUE must be a string.' })
  RABBITMQ_USERS_QUEUE?: string;

  @IsOptional()
  @IsString({ message: 'RABBITMQ_FILES_QUEUE must be a string.' })
  RABBITMQ_FILES_QUEUE?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean({ message: 'RABBITMQ_REQUEUE_ON_ERROR must be a boolean.' })
  RABBITMQ_REQUEUE_ON_ERROR?: boolean;

  @IsOptional()
  @IsString({ message: 'RABBITMQ_MAX_RETRIES must be a string.' })
  RABBITMQ_MAX_RETRIES?: string;

  @IsOptional()
  @IsString({ message: 'RABBITMQ_RETRY_BASE_DELAY_MS must be a string.' })
  RABBITMQ_RETRY_BASE_DELAY_MS?: string;

  @IsOptional()
  @IsString({ message: 'RABBITMQ_RETRY_MAX_DELAY_MS must be a string.' })
  RABBITMQ_RETRY_MAX_DELAY_MS?: string;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean({ message: 'EVENTS_PUBLISH_REQUIRED must be a boolean.' })
  EVENTS_PUBLISH_REQUIRED?: boolean;
}
