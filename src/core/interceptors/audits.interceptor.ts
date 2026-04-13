import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Request } from 'express';
import { Prisma } from 'generated/prisma/client';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { prisma } from '../lib/prisma';

interface AuthenticatedRequest extends Request {
  user?: { uuid?: string; userUuid?: string };
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  /**
   * Executes intercept.
   * @param context Input parameter for intercept.
   * @param next Input parameter for intercept.
   * @returns The result of intercept.
   */
  // biome-ignore lint/suspicious/noExplicitAny: response data shape is unknown at interceptor level
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const user = request.user;
    const userIp = request.ip;
    const userAgent = request.headers['user-agent'];
    const entity = this.extractEntity(request.path);
    const action = request.method.toUpperCase();
    const url = request.url;
    const dataUuid = request.params?.uuid || request.body?.uuid;
    const oldDataPromise = this.resolveOldData(entity, action, dataUuid);

    return next.handle().pipe(
      tap(async (responseData) => {
        const oldData = oldDataPromise ? await oldDataPromise : null;
        const newData =
          action === 'PUT' || action === 'PATCH' || action === 'DELETE'
            ? responseData
            : null;
        await prisma.audit.create({
          data: {
            entity: entity ?? 'unknown',
            method: action,
            url,
            userUuid: user ? (user.uuid ?? user.userUuid ?? null) : null,
            ip: userIp,
            userAgent,
            oldData:
              oldData != null
                ? (oldData as Prisma.InputJsonValue)
                : Prisma.JsonNull,
            newData:
              newData != null
                ? (newData as Prisma.InputJsonValue)
                : Prisma.JsonNull,
          },
        });
      })
    );
  }

  private extractEntity(pathname: string): string | null {
    const segments = pathname.split('/').filter(Boolean);
    return segments.length >= 4 ? segments[3] : null;
  }

  private resolveOldData(
    entity: string | null,
    action: string,
    dataUuid?: string
  ): Promise<unknown> | null {
    if (!entity || !dataUuid || (action !== 'PUT' && action !== 'DELETE')) {
      return null;
    }

    switch (entity) {
      case 'users':
        return prisma.user.findUnique({ where: { uuid: dataUuid } });
      case 'audits':
        return prisma.audit.findUnique({ where: { uuid: dataUuid } });
      case 'logs':
        return prisma.errorLog.findUnique({ where: { uuid: dataUuid } });
      case 'notifications':
        return prisma.notification.findUnique({ where: { uuid: dataUuid } });
      case 'files':
        return prisma.file.findUnique({ where: { uuid: dataUuid } });
      default:
        return null;
    }
  }
}
