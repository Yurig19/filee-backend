import {
  ArgumentsHost,
  BadRequestException,
  Catch,
  ConflictException,
  ExceptionFilter,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { Prisma } from 'generated/prisma/client';
import { ErrorResponseDto } from '../enums/errors/dtos/error.dto';
import { HttpStatusCodeEnum } from '../enums/errors/statusCodeErrors.enum';
import { HttpStatusTextEnum } from '../enums/errors/statusTextError.enum';
import { DomainConflictError } from '../errors/domain/domain-conflict.error';
import { DomainValidationError } from '../errors/domain/domain-validation.error';
import { prisma } from '../lib/prisma';

@Injectable()
@Catch()
export class BaseExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(BaseExceptionFilter.name);
  private static readonly SENSITIVE_KEYS = new Set([
    'password',
    'pass',
    'token',
    'accesstoken',
    'refreshtoken',
    'authorization',
    'cookie',
    'secret',
    'apikey',
    'clientsecret',
  ]);

  /**
   * Executes catch.
   * @param exception Input parameter for catch.
   * @param host Input parameter for catch.
   * @returns The result of catch.
   */
  async catch(exception: unknown, host: ArgumentsHost): Promise<void> {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let errorResponse: ErrorResponseDto = {
      message: 'An unexpected error occurred',
      statusCode: HttpStatusCodeEnum.INTERNAL_SERVER_ERROR,
      error: HttpStatusTextEnum.INTERNAL_SERVER_ERROR,
    };

    let isHandled = true;

    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      errorResponse = this.handlePrismaError(exception);
    } else if (exception instanceof DomainValidationError) {
      errorResponse = {
        message: exception.message,
        statusCode: HttpStatusCodeEnum.BAD_REQUEST,
        error: HttpStatusTextEnum.BAD_REQUEST,
      };
    } else if (exception instanceof DomainConflictError) {
      errorResponse = {
        message: exception.message,
        statusCode: HttpStatusCodeEnum.CONFLICT,
        error: HttpStatusTextEnum.CONFLICT,
      };
    } else if (exception instanceof BadRequestException) {
      errorResponse = this.formatHttpException(
        exception,
        HttpStatusTextEnum.BAD_REQUEST
      );
    } else if (exception instanceof UnauthorizedException) {
      errorResponse = this.formatHttpException(
        exception,
        HttpStatusTextEnum.UNAUTHORIZED
      );
    } else if (exception instanceof ForbiddenException) {
      errorResponse = this.formatHttpException(
        exception,
        HttpStatusTextEnum.FORBIDDEN
      );
    } else if (exception instanceof NotFoundException) {
      errorResponse = this.formatHttpException(
        exception,
        HttpStatusTextEnum.NOT_FOUND
      );
    } else if (exception instanceof ConflictException) {
      errorResponse = this.formatHttpException(
        exception,
        HttpStatusTextEnum.CONFLICT
      );
    } else if (exception instanceof InternalServerErrorException) {
      errorResponse = this.formatHttpException(
        exception,
        HttpStatusTextEnum.INTERNAL_SERVER_ERROR
      );
    } else if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const errorText = this.getErrorTextFromStatusCode(statusCode);
      errorResponse = this.formatHttpException(exception, errorText);
    } else if (exception instanceof Error) {
      isHandled = false;
      errorResponse = {
        message: exception.message,
        statusCode: HttpStatusCodeEnum.INTERNAL_SERVER_ERROR,
        error: HttpStatusTextEnum.INTERNAL_SERVER_ERROR,
      };

      this.logUnhandledError(exception, request);
    } else {
      isHandled = false;
      this.logUnknownError(exception, request);
    }

    try {
      await prisma.errorLog.create({
        data: {
          error: errorResponse.message,
          statusCode: errorResponse.statusCode,
          statusText: errorResponse.error,
          method: request.method,
          path: request.url,
          ip: request.ip,
          userAgent: request.headers['user-agent'],
        },
      });
    } catch (logError) {
      this.logger.error('Failed to persist error log', logError as Error);
    }

    if (!isHandled) {
      this.logger.error(
        `Unhandled error occurred at ${request.method} ${request.url}`
      );
    }

    response.status(errorResponse.statusCode).json(errorResponse);
  }

  /**
   * Executes logUnhandledError.
   * @param error Input parameter for logUnhandledError.
   * @param request Input parameter for logUnhandledError.
   * @returns The result of logUnhandledError.
   */
  private logUnhandledError(error: Error, request: Request): void {
    this.logger.error('=====================================');
    this.logger.error('🔴 UNHANDLED ERROR DETECTED 🔴');
    this.logger.error('=====================================');
    this.logger.error(`Error Type: ${error.constructor.name}`);
    this.logger.error(`Message: ${error.message}`);
    this.logger.error(`Request: ${request.method} ${request.url}`);
    this.logger.error(`IP: ${request.ip}`);
    this.logger.error(`User-Agent: ${request.headers['user-agent']}`);

    if (request.body && Object.keys(request.body).length > 0) {
      this.logger.error(
        `Request Body: ${JSON.stringify(
          this.sanitizeRequestData(request.body),
          null,
          2
        )}`
      );
    }

    if (request.params && Object.keys(request.params).length > 0) {
      this.logger.error(
        `Request Params: ${JSON.stringify(
          this.sanitizeRequestData(request.params),
          null,
          2
        )}`
      );
    }

    if (request.query && Object.keys(request.query).length > 0) {
      this.logger.error(
        `Request Query: ${JSON.stringify(
          this.sanitizeRequestData(request.query),
          null,
          2
        )}`
      );
    }

    this.logger.error('Stack Trace:');
    this.logger.error(error.stack || 'No stack trace available');

    this.logger.error('Full Error Object:');
    this.logger.error(
      JSON.stringify(error, Object.getOwnPropertyNames(error), 2)
    );

    this.logger.error('=====================================');
  }

  /**
   * Executes logUnknownError.
   * @param exception Input parameter for logUnknownError.
   * @param request Input parameter for logUnknownError.
   * @returns The result of logUnknownError.
   */
  private logUnknownError(exception: unknown, request: Request): void {
    this.logger.error('=====================================');
    this.logger.error('🔴 UNKNOWN ERROR TYPE DETECTED 🔴');
    this.logger.error('=====================================');
    this.logger.error(`Request: ${request.method} ${request.url}`);
    this.logger.error(`Exception Type: ${typeof exception}`);
    this.logger.error('Exception Details:');

    try {
      this.logger.error(JSON.stringify(exception, null, 2));
    } catch {
      this.logger.error(String(exception));
    }

    this.logger.error('=====================================');
  }

  /**
   * Redacts sensitive request fields before logging.
   * @param value Input parameter for sanitizeRequestData.
   * @param currentKey Input parameter for sanitizeRequestData.
   * @returns The sanitized result.
   */
  private sanitizeRequestData(value: unknown, currentKey?: string): unknown {
    if (
      currentKey &&
      BaseExceptionFilter.SENSITIVE_KEYS.has(currentKey.toLowerCase())
    ) {
      return '[REDACTED]';
    }

    if (Array.isArray(value)) {
      return value.map((item) => this.sanitizeRequestData(item));
    }

    if (value && typeof value === 'object') {
      return Object.fromEntries(
        Object.entries(value).map(([key, nestedValue]) => [
          key,
          this.sanitizeRequestData(nestedValue, key),
        ])
      );
    }

    return value;
  }

  /**
   * Executes handlePrismaError.
   * @param error Input parameter for handlePrismaError.
   * @returns The result of handlePrismaError.
   */
  private handlePrismaError(
    error: Prisma.PrismaClientKnownRequestError
  ): ErrorResponseDto {
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    const meta = error.meta as Record<string, any> | undefined;
    const columnName =
      meta && typeof meta.column_name === 'string'
        ? meta.column_name
        : 'unknown';
    const target = meta ? meta.target : undefined;
    const targetText =
      Array.isArray(target) && target.length > 0
        ? target.join(', ')
        : 'unique field';
    const fieldName =
      meta && typeof meta.field_name === 'string' ? meta.field_name : 'unknown';
    const constraint =
      meta && typeof meta.constraint === 'string' ? meta.constraint : 'unknown';
    const path = meta && typeof meta.path === 'string' ? meta.path : 'unknown';
    const details =
      meta && typeof meta.details === 'string' ? meta.details : '';

    switch (error.code) {
      case 'P2000':
        return {
          statusCode: HttpStatusCodeEnum.BAD_REQUEST,
          error: HttpStatusTextEnum.BAD_REQUEST,
          message: `The value provided for the field "${columnName}" is too long.`,
        };

      case 'P2001':
        return {
          statusCode: HttpStatusCodeEnum.NOT_FOUND,
          error: HttpStatusTextEnum.NOT_FOUND,
          message: 'The requested record could not be found.',
        };

      case 'P2002':
        return {
          statusCode: HttpStatusCodeEnum.CONFLICT,
          error: HttpStatusTextEnum.CONFLICT,
          message: `A record with the same ${targetText} already exists.`,
        };

      case 'P2003':
        return {
          statusCode: HttpStatusCodeEnum.BAD_REQUEST,
          error: HttpStatusTextEnum.BAD_REQUEST,
          message: `Invalid reference for field "${fieldName}".`,
        };

      case 'P2011':
        return {
          statusCode: HttpStatusCodeEnum.BAD_REQUEST,
          error: HttpStatusTextEnum.BAD_REQUEST,
          message: `A required field is missing: ${constraint}.`,
        };

      case 'P2012':
        return {
          statusCode: HttpStatusCodeEnum.BAD_REQUEST,
          error: HttpStatusTextEnum.BAD_REQUEST,
          message: `A required value was not provided for "${path}".`,
        };

      case 'P2020':
        return {
          statusCode: HttpStatusCodeEnum.BAD_REQUEST,
          error: HttpStatusTextEnum.BAD_REQUEST,
          message: `The provided value is out of range. ${details}`,
        };

      case 'P2025':
        return {
          statusCode: HttpStatusCodeEnum.NOT_FOUND,
          error: HttpStatusTextEnum.NOT_FOUND,
          message:
            'The operation failed because one or more required records were not found.',
        };

      default:
        this.logger.error('=====================================');
        this.logger.error('🔴 UNHANDLED PRISMA ERROR CODE 🔴');
        this.logger.error('=====================================');
        this.logger.error(`Prisma Error Code: ${error.code}`);
        this.logger.error(`Message: ${error.message}`);
        this.logger.error(`Meta: ${JSON.stringify(meta, null, 2)}`);
        this.logger.error(`Client Version: ${error.clientVersion}`);
        this.logger.error('=====================================');

        return {
          statusCode: HttpStatusCodeEnum.INTERNAL_SERVER_ERROR,
          error: HttpStatusTextEnum.INTERNAL_SERVER_ERROR,
          message: 'A database error occurred. Please try again later.',
        };
    }
  }

  /**
   * Executes formatHttpException.
   * @param exception Input parameter for formatHttpException.
   * @param errorType Input parameter for formatHttpException.
   * @returns The result of formatHttpException.
   */
  private formatHttpException(
    exception: HttpException,
    errorType: HttpStatusTextEnum
  ): ErrorResponseDto {
    const status = exception.getStatus();
    const res = exception.getResponse();

    let message: string;

    if (typeof res === 'string') {
      message = res;
      // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    } else if (typeof res === 'object' && (res as any).message) {
      // biome-ignore lint/suspicious/noExplicitAny: <explanation>
      message = Array.isArray((res as any).message)
        ? // biome-ignore lint/suspicious/noExplicitAny: <explanation>
          (res as any).message.join(', ')
        : // biome-ignore lint/suspicious/noExplicitAny: <explanation>
          (res as any).message;
    } else {
      message = exception.message;
    }

    return {
      message,
      statusCode: status,
      error: errorType,
    };
  }

  /**
   * Executes getErrorTextFromStatusCode.
   * @param statusCode Input parameter for getErrorTextFromStatusCode.
   * @returns The result of getErrorTextFromStatusCode.
   */
  private getErrorTextFromStatusCode(statusCode: number): HttpStatusTextEnum {
    const mapping: Record<number, HttpStatusTextEnum> = {
      [HttpStatusCodeEnum.OK]: HttpStatusTextEnum.OK,
      [HttpStatusCodeEnum.CREATED]: HttpStatusTextEnum.CREATED,
      [HttpStatusCodeEnum.ACCEPTED]: HttpStatusTextEnum.ACCEPTED,
      [HttpStatusCodeEnum.NO_CONTENT]: HttpStatusTextEnum.NO_CONTENT,
      [HttpStatusCodeEnum.MOVED_PERMANENTLY]:
        HttpStatusTextEnum.MOVED_PERMANENTLY,
      [HttpStatusCodeEnum.FOUND]: HttpStatusTextEnum.FOUND,
      [HttpStatusCodeEnum.SEE_OTHER]: HttpStatusTextEnum.SEE_OTHER,
      [HttpStatusCodeEnum.NOT_MODIFIED]: HttpStatusTextEnum.NOT_MODIFIED,
      [HttpStatusCodeEnum.TEMPORARY_REDIRECT]:
        HttpStatusTextEnum.TEMPORARY_REDIRECT,
      [HttpStatusCodeEnum.PERMANENT_REDIRECT]:
        HttpStatusTextEnum.PERMANENT_REDIRECT,
      [HttpStatusCodeEnum.BAD_REQUEST]: HttpStatusTextEnum.BAD_REQUEST,
      [HttpStatusCodeEnum.UNAUTHORIZED]: HttpStatusTextEnum.UNAUTHORIZED,
      [HttpStatusCodeEnum.FORBIDDEN]: HttpStatusTextEnum.FORBIDDEN,
      [HttpStatusCodeEnum.NOT_FOUND]: HttpStatusTextEnum.NOT_FOUND,
      [HttpStatusCodeEnum.METHOD_NOT_ALLOWED]:
        HttpStatusTextEnum.METHOD_NOT_ALLOWED,
      [HttpStatusCodeEnum.REQUEST_TIMEOUT]: HttpStatusTextEnum.REQUEST_TIMEOUT,
      [HttpStatusCodeEnum.CONFLICT]: HttpStatusTextEnum.CONFLICT,
      [HttpStatusCodeEnum.PAYLOAD_TOO_LARGE]:
        HttpStatusTextEnum.PAYLOAD_TOO_LARGE,
      [HttpStatusCodeEnum.UNSUPPORTED_MEDIA_TYPE]:
        HttpStatusTextEnum.UNSUPPORTED_MEDIA_TYPE,
      [HttpStatusCodeEnum.UNPROCESSABLE_ENTITY]:
        HttpStatusTextEnum.UNPROCESSABLE_ENTITY,
      [HttpStatusCodeEnum.TOO_MANY_REQUESTS]:
        HttpStatusTextEnum.TOO_MANY_REQUESTS,
      [HttpStatusCodeEnum.INTERNAL_SERVER_ERROR]:
        HttpStatusTextEnum.INTERNAL_SERVER_ERROR,
      [HttpStatusCodeEnum.NOT_IMPLEMENTED]: HttpStatusTextEnum.NOT_IMPLEMENTED,
      [HttpStatusCodeEnum.BAD_GATEWAY]: HttpStatusTextEnum.BAD_GATEWAY,
      [HttpStatusCodeEnum.SERVICE_UNAVAILABLE]:
        HttpStatusTextEnum.SERVICE_UNAVAILABLE,
      [HttpStatusCodeEnum.GATEWAY_TIMEOUT]: HttpStatusTextEnum.GATEWAY_TIMEOUT,
    };

    return mapping[statusCode] || HttpStatusTextEnum.INTERNAL_SERVER_ERROR;
  }
}
