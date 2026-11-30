import { Logger } from "@nestjs/common";
import {
  ConnectedSocket,
  MessageBody,
  SubscribeMessage,
  WebSocketGateway,
  WsException,
} from "@nestjs/websockets";
import { type Socket } from "socket.io";
import { REALTIME_NAMESPACE, type SocketData } from "../../infra/realtime/realtime.gateway";
import { ChatService } from "./chat.service";

/**
 * Chat-specific socket handlers on the same `/realtime` namespace `RealtimeGateway` already
 * authenticates — socket.io's `server.of(name)` is idempotent, so this class's handlers attach
 * to the identical underlying namespace rather than a second one. `client.data.userId` is set
 * by `RealtimeGateway#handleConnection` before any of these can fire (a client cannot send an
 * event before its connection has completed), so it is safe to trust here without re-checking
 * the JWT.
 */
@WebSocketGateway({ namespace: REALTIME_NAMESPACE })
export class ChatGateway {
  private readonly logger = new Logger(ChatGateway.name);

  constructor(private readonly chat: ChatService) {}

  @SubscribeMessage("conversation:join")
  async joinConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ): Promise<{ event: string; data: { conversationId: string } }> {
    const { userId } = client.data as SocketData;
    // Throws (CONVERSATION_NOT_FOUND) if this user is not a side of the conversation, which
    // keeps a client from joining — and therefore overhearing — a conversation of someone else's.
    await this.chat.loadForUser(data.conversationId, userId);
    await client.join(`conversation:${data.conversationId}`);
    return { event: "conversation:joined", data: { conversationId: data.conversationId } };
  }

  @SubscribeMessage("conversation:leave")
  async leaveConversation(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ): Promise<void> {
    await client.leave(`conversation:${data.conversationId}`);
  }

  @SubscribeMessage("typing:start")
  async typingStart(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ): Promise<void> {
    await this.broadcastTyping(client, data.conversationId, true);
  }

  @SubscribeMessage("typing:stop")
  async typingStop(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { conversationId: string },
  ): Promise<void> {
    await this.broadcastTyping(client, data.conversationId, false);
  }

  private async broadcastTyping(
    client: Socket,
    conversationId: string,
    typing: boolean,
  ): Promise<void> {
    const { userId } = client.data as SocketData;
    try {
      await this.chat.loadForUser(conversationId, userId);
    } catch {
      throw new WsException("Not a member of this conversation");
    }
    // `client.to(...)` (not the shared server) so the sender does not see their own typing event.
    client.to(`conversation:${conversationId}`).emit("typing", { conversationId, userId, typing });
    this.logger.debug({ conversationId, userId, typing }, "typing broadcast");
  }
}
