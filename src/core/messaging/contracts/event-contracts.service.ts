import { fileCreatedV1Schema } from '@/core/messaging/schemas/file-created.v1.contract';
import { userCreatedV1Schema } from '@/core/messaging/schemas/user-created.v1.contract';
import { Injectable } from '@nestjs/common';
import { validateAgainstSchema } from './schema-validator';

@Injectable()
export class EventContractsService {
  validateUserCreated(payload: unknown): {
    valid: boolean;
    errors: string[];
  } {
    const errors = validateAgainstSchema(userCreatedV1Schema, payload);

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  validateFileCreated(payload: unknown): {
    valid: boolean;
    errors: string[];
  } {
    const errors = validateAgainstSchema(fileCreatedV1Schema, payload);

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}
