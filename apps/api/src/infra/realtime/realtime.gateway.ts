import { type AccessTokenClaims } from "@aurevia/shared";
import { Logger } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import {
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { type Namespace, type Socket } from "socket.io";
import { ConfigService } from "../../config/config.service";

export const REALTIME_NAMESPACE = "/realtime";

/**
 * Data attached to every authenticated socket. Feature gateways on this same namespace (e.g.
 * `ChatGateway`) read `client.data.userId` — it is only ever set here, after the token is
 * verified, so any handler that fires after a connection has survived this far can trust it.
 */
export interface SocketData {
  userId: string;
  roles: AccessTokenClaims["roles"];
}

/**
 * Connection lifecycle + auth for the whole `/realtime` namespace. No chat/business logic here
 * — feature modules add their own `@WebSocketGateway({ namespace: REALTIME_NAMESPACE })` class
 * with `@SubscribeMessage` handlers on the same namespace (socket.io's `server.of(name)` is
 * idempotent, so they share one underlying namespace) and emit through `RealtimeGateway.server`
 * (e.g. `server.to(room).emit(...)`).
 */
@WebSocketGateway({ namespace: REALTIME_NAMESPACE })
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server: Namespace;

  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  afterInit(): void {
    this.logger.log(`Socket.IO namespace ${REALTIME_NAMESPACE} ready`);
  }

  /**
   * The access token travels in `handshake.auth.token`, the same bearer token used for HTTP —
   * never in a query string, which would land in access logs and proxy caches.
   */
  async handleConnection(client: Socket): Promise<void> {
    const token = client.handshake.auth?.token as unknown;

    if (typeof token !== "string" || !token) {
      this.logger.warn({ socketId: client.id }, "Socket rejected: no token");
      client.disconnect(true);
      return;
    }

    try {
      const claims = await this.jwt.verifyAsync<AccessTokenClaims>(token, {
        secret: this.config.get("JWT_ACCESS_SECRET"),
      });
      const data: SocketData = { userId: claims.sub, roles: claims.roles ?? [] };
      client.data = data;
      await client.join(`user:${claims.sub}`);
      this.logger.log({ socketId: client.id, userId: claims.sub }, "Socket connected");
    } catch {
      this.logger.warn({ socketId: client.id }, "Socket rejected: invalid or expired token");
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    const data = client.data as Partial<SocketData> | undefined;
    this.logger.log({ socketId: client.id, userId: data?.userId }, "Socket disconnected");
  }

  @SubscribeMessage("ping")
  ping(): { event: string; data: { at: string } } {
    return { event: "pong", data: { at: new Date().toISOString() } };
  }
}
