import {
  BadRequestException,
  ConflictException,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Prisma } from 'generated/prisma/client';

const logger = new Logger('PrismaErrorHelper');

/**
 * Executes handlePrismaError.
 * @param error Input parameter for handlePrismaError.
 * @returns The result of handlePrismaError.
 */
export function handlePrismaError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    const meta = error.meta as Record<string, any>;

    switch (error.code) {
      case 'P2000': {
        const columnName =
          meta && typeof meta.column_name === 'string'
            ? meta.column_name
            : 'unknown';
        throw new BadRequestException(
          `The value provided for the field "${columnName}" is too long.`
        );
      }

      case 'P2001':
        throw new BadRequestException(
          'The requested record could not be found.'
        );

      case 'P2002': {
        const target = meta ? meta.target : undefined;
        const targetText =
          Array.isArray(target) && target.length > 0
            ? target.join(', ')
            : 'unique field';
        throw new ConflictException(
          `A record with the same ${targetText} already exists.`
        );
      }

      case 'P2003': {
        const fieldName =
          meta && typeof meta.field_name === 'string'
            ? meta.field_name
            : 'unknown';
        throw new BadRequestException(
          `Invalid reference for field "${fieldName}".`
        );
      }

      case 'P2011': {
        const constraint =
          meta && typeof meta.constraint === 'string'
            ? meta.constraint
            : 'unknown';
        throw new BadRequestException(
          `A required field is missing: ${constraint}.`
        );
      }

      case 'P2012': {
        const path =
          meta && typeof meta.path === 'string' ? meta.path : 'unknown';
        throw new BadRequestException(
          `A required value was not provided for "${path}".`
        );
      }

      case 'P2020': {
        const details =
          meta && typeof meta.details === 'string' ? meta.details : '';
        throw new BadRequestException(
          `The provided value is out of range. ${details}`
        );
      }

      case 'P2025':
        throw new BadRequestException(
          'The operation failed because one or more required records were not found.'
        );

      default:
        logger.error(
          `Unhandled Prisma error code: ${error.code}`,
          JSON.stringify(meta)
        );

        throw new InternalServerErrorException(
          'A database error occurred. Please try again later.'
        );
    }
  }

  logger.error('Unexpected error', error);
  throw new InternalServerErrorException(
    'An unexpected server error occurred.'
  );
}
