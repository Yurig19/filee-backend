import { applyDecorators } from '@nestjs/common';
import { Controller } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiTags } from '@nestjs/swagger';
import { EnvSchema } from '../config/env/env.schema';

/**
 * Executes ApiController.
 * @param path Input parameter for ApiController.
 * @returns The result of ApiController.
 */
export function ApiController(path: string): ClassDecorator {
  const config = new ConfigService<EnvSchema>();

  const version = config.get<string>('API_VERSION') || 'v1';
  const capitalizedTag = path.charAt(0).toUpperCase() + path.slice(1);

  return applyDecorators(
    ApiTags(capitalizedTag),
    Controller({ path, version })
  );
}
