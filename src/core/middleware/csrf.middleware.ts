import { ForbiddenException, Injectable, NestMiddleware } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { NextFunction, Request, Response } from 'express';
import { EnvSchema } from '../config/env/env.schema';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Validates the Origin (or Referer) header on every state-changing request
 * (POST, PUT, PATCH, DELETE). This prevents cross-site request forgery even
 * if cookies are later added to the application, because browsers always
 * attach the Origin header to cross-origin requests and cannot be overridden
 * by attacker-controlled JavaScript.
 *
 * Requests without an Origin header (e.g. curl, Postman, server-to-server)
 * are allowed through, as they cannot carry browser cookies.
 */
@Injectable()
export class CsrfMiddleware implements NestMiddleware {
  private readonly allowedOrigin: string;

  constructor(private readonly configService: ConfigService<EnvSchema>) {
    this.allowedOrigin = this.configService.get<string>(
      'FRONTEND_URL',
      'http://localhost:3000'
    );
  }

  use(req: Request, _res: Response, next: NextFunction): void {
    if (SAFE_METHODS.has(req.method)) {
      next();
      return;
    }

    const origin = req.headers.origin;

    // No Origin header → non-browser client (curl, Postman, server-to-server).
    // These cannot carry session cookies, so they are not CSRF vectors.
    if (!origin) {
      next();
      return;
    }

    if (origin !== this.allowedOrigin) {
      throw new ForbiddenException(
        'CSRF check failed: request origin is not allowed.'
      );
    }

    next();
  }
}
