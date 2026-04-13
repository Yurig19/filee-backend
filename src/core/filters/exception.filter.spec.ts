import {
  ArgumentsHost,
  BadRequestException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { DomainValidationError } from '../errors/domain/domain-validation.error';

jest.mock('../lib/prisma', () => ({
  prisma: {
    errorLog: {
      create: jest.fn(),
    },
  },
}));

jest.mock(
  'generated/prisma/client',
  () => ({
    Prisma: {
      PrismaClientKnownRequestError: class PrismaClientKnownRequestError extends Error {
        code = 'P2002';
        meta = undefined;
        clientVersion = 'test';
      },
    },
  }),
  { virtual: true }
);

import { prisma } from '../lib/prisma';
import { BaseExceptionFilter } from './exception.filter';

describe('BaseExceptionFilter', () => {
  let filter: BaseExceptionFilter;
  let loggerErrorSpy: jest.SpyInstance;
  const createLogMock = prisma.errorLog.create as jest.Mock;

  beforeEach(() => {
    filter = new BaseExceptionFilter();
    createLogMock.mockResolvedValue(undefined);
    loggerErrorSpy = jest
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.clearAllMocks();
  });

  it('should format BadRequestException responses and persist the error log', async () => {
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const request = {
      method: 'POST',
      url: '/users',
      ip: '127.0.0.1',
      headers: {
        'user-agent': 'jest',
      },
      body: {},
      params: {},
      query: {},
    };

    const host = createHost(request, response);

    await filter.catch(new BadRequestException('Invalid payload'), host);

    expect(createLogMock).toHaveBeenCalledWith({
      data: expect.objectContaining({
        error: 'Invalid payload',
        statusCode: HttpStatus.BAD_REQUEST,
        statusText: 'Bad Request',
        method: 'POST',
        path: '/users',
      }),
    });
    expect(response.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(response.json).toHaveBeenCalledWith({
      message: 'Invalid payload',
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
    });
  });

  it('should redact sensitive request fields when logging unhandled errors', async () => {
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const request = {
      method: 'POST',
      url: '/auth/login',
      ip: '127.0.0.1',
      headers: {
        'user-agent': 'jest',
      },
      body: {
        email: 'john@example.com',
        password: 'super-secret',
        nested: {
          token: 'jwt-token',
        },
      },
      params: {},
      query: {
        accessToken: 'query-token',
      },
    };

    const host = createHost(request, response);

    await filter.catch(new Error('boom'), host);

    const loggedMessages = loggerErrorSpy.mock.calls
      .map(([message]) => message)
      .filter((message): message is string => typeof message === 'string')
      .join('\n');

    expect(loggedMessages).toContain('[REDACTED]');
    expect(loggedMessages).not.toContain('super-secret');
    expect(loggedMessages).not.toContain('jwt-token');
    expect(loggedMessages).not.toContain('query-token');
    expect(response.status).toHaveBeenCalledWith(
      HttpStatus.INTERNAL_SERVER_ERROR
    );
  });

  it('should map DomainValidationError to a 400 response', async () => {
    const response = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn(),
    };
    const request = {
      method: 'POST',
      url: '/users',
      ip: '127.0.0.1',
      headers: {
        'user-agent': 'jest',
      },
      body: {},
      params: {},
      query: {},
    };

    await filter.catch(
      new DomainValidationError('Domain validation failed'),
      createHost(request, response)
    );

    expect(response.status).toHaveBeenCalledWith(HttpStatus.BAD_REQUEST);
    expect(response.json).toHaveBeenCalledWith({
      message: 'Domain validation failed',
      statusCode: HttpStatus.BAD_REQUEST,
      error: 'Bad Request',
    });
  });
});

function createHost(request: object, response: object): ArgumentsHost {
  return {
    switchToHttp: () => ({
      getRequest: () => request,
      getResponse: () => response,
    }),
  } as ArgumentsHost;
}
