import { Logger } from "@nestjs/common";
import {
  type OnGatewayConnection,
  type OnGatewayDisconnect,
  type OnGatewayInit,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from "@nestjs/websockets";
import { type Namespace, type Socket } from "socket.io";

export const REALTIME_NAMESPACE = "/realtime";

/**
 * Base gateway: connection lifecycle + a `ping` health event. No chat/business logic here;
 * feature modules emit through `RealtimeGateway.server` (e.g. `server.to(room).emit(...)`).
 */
@WebSocketGateway({ namespace: REALTIME_NAMESPACE })
export class RealtimeGateway implements OnGatewayInit, OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(RealtimeGateway.name);

  @WebSocketServer()
  server: Namespace;

  afterInit(): void {
    this.logger.log(`Socket.IO namespace ${REALTIME_NAMESPACE} ready`);
  }

  handleConnection(client: Socket): void {
    // TODO(auth): verify the JWT from `client.handshake.auth.token` and join `user:<id>`;
    // disconnect the socket when the token is missing or invalid.
    this.logger.log({ socketId: client.id, ip: client.handshake.address }, "Socket connected");
  }

  handleDisconnect(client: Socket): void {
    this.logger.log({ socketId: client.id }, "Socket disconnected");
  }

  @SubscribeMessage("ping")
  ping(): { event: string; data: { at: string } } {
    return { event: "pong", data: { at: new Date().toISOString() } };
  }
}
