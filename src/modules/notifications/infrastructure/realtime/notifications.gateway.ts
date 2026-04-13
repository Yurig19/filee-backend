import { FileCreatedEventPayload } from '@/core/messaging/contracts/file-created.event';
import { UserCreatedEventPayload } from '@/core/messaging/contracts/user-created.event';
import {
  JWT_AUDIENCE,
  JWT_ISSUER,
} from '@/core/security/constants/jwt.constants';
import { Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { NOTIFICATION_EVENTS } from '../../domain/constants/notification-events';

@WebSocketGateway({
  namespace: '/notifications',
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
})
export class NotificationsGateway
  implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect
{
  @WebSocketServer()
  private readonly server: Server;

  private readonly logger = new Logger(NotificationsGateway.name);

  constructor(private readonly jwtService: JwtService) {}

  /**
   * Registers a per-message middleware that re-validates the JWT on every
   * incoming event. This ensures that a token revoked or expired after the
   * initial handshake is rejected immediately rather than allowed to keep
   * receiving/sending events until the socket is closed.
   */
  afterInit(server: Server): void {
    server.use((socket: Socket, next) => {
      const userUuid = this.extractUserUuidFromToken(socket);

      if (!userUuid) {
        return next(new Error('Unauthorized'));
      }

      // Store claims so handlers can read them without re-parsing the token
      socket.data.userUuid = userUuid;

      // Register a per-event middleware for ongoing validation
      socket.use(([_event], nextEvent) => {
        if (!this.extractUserUuidFromToken(socket)) {
          socket.emit('error', { message: 'Token expired. Please reconnect.' });
          socket.disconnect(true);
          return;
        }
        nextEvent();
      });

      next();
    });
  }

  handleConnection(client: Socket): void {
    // userUuid is already validated and stored by afterInit middleware
    if (client.data.userUuid) {
      client.join(this.userRoom(client.data.userUuid as string));
      this.logger.log(`WS client connected: ${client.id}`);
    }
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`WS client disconnected: ${client.id}`);
  }

  broadcastUserCreated(payload: UserCreatedEventPayload): void {
    this.server.emit(NOTIFICATION_EVENTS.USER_CREATED, payload);
    this.server
      .to(this.userRoom(payload.userUuid))
      .emit(NOTIFICATION_EVENTS.USER_CREATED_PRIVATE, payload);
  }

  broadcastFileCreated(payload: FileCreatedEventPayload): void {
    this.server.emit(NOTIFICATION_EVENTS.FILE_CREATED, payload);

    if (payload.userUuid) {
      this.server
        .to(this.userRoom(payload.userUuid))
        .emit(NOTIFICATION_EVENTS.FILE_CREATED_PRIVATE, payload);
    }
  }

  private extractUserUuidFromToken(client: Socket): string | null {
    const token = this.extractToken(client);
    if (!token) return null;

    try {
      const payload = this.jwtService.verify<{ userUuid?: string }>(token, {
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });

      return payload.userUuid ?? null;
    } catch {
      return null;
    }
  }

  private extractToken(client: Socket): string | null {
    const handshakeAuth = client.handshake.auth;
    const authToken = handshakeAuth ? handshakeAuth.token : undefined;
    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken.startsWith('Bearer ')
        ? authToken.slice(7).trim()
        : authToken.trim();
    }

    const headerAuth = client.handshake.headers.authorization;
    if (typeof headerAuth === 'string' && headerAuth.startsWith('Bearer ')) {
      return headerAuth.slice(7).trim();
    }

    return null;
  }

  private userRoom(userUuid: string): string {
    return `user:${userUuid}`;
  }
}
