import {
  JWT_AUDIENCE,
  JWT_ISSUER,
} from '@/core/security/constants/jwt.constants';
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

type RequestWithUser = Request & {
  user?: {
    userUuid: string;
  };
  headers: {
    authorization?: string;
  };
};

@Injectable()
export class NotificationsJwtGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<RequestWithUser>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Missing bearer token.');
    }

    try {
      const payload = this.jwtService.verify<{ userUuid?: string }>(token, {
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });

      if (!payload.userUuid) {
        throw new UnauthorizedException('Token without userUuid claim.');
      }

      request.user = { userUuid: payload.userUuid };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token.');
    }
  }

  private extractToken(request: RequestWithUser): string | null {
    const authHeader = request.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }

    const token = authHeader.slice(7).trim();
    return token.length > 0 ? token : null;
  }
}
