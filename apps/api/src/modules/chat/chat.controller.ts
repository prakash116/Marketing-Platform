import {
  type ChatPermissionQuery,
  chatPermissionQuerySchema,
  type ConversationListQuery,
  type MessageListQuery,
  type SendMessageInput,
  type StartConversationInput,
  conversationListQuerySchema,
  messageListQuerySchema,
  sendMessageSchema,
  startConversationSchema,
} from "@aurevia/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { ChatService } from "./chat.service";

@ApiTags("Chat")
@ApiBearerAuth()
@Controller("conversations")
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get()
  @ApiZodQuery(conversationListQuerySchema)
  @ApiOperation({ summary: "My conversations, most recent activity first" })
  list(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(conversationListQuerySchema)) query: ConversationListQuery,
  ) {
    return this.chat.list(userId, query);
  }

  @Get("permission")
  @ApiZodQuery(chatPermissionQuerySchema)
  @ApiOperation({
    summary: "Business: can I message this creator yet, and the existing conversation if any",
  })
  permission(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(chatPermissionQuerySchema)) query: ChatPermissionQuery,
  ) {
    return this.chat.permission(userId, query.creatorId);
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiZodBody(startConversationSchema)
  @ApiOperation({
    summary: "Start (or reuse) the conversation with a creator/business you have a relation with",
  })
  start(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(startConversationSchema)) body: StartConversationInput,
  ) {
    return this.chat.start(userId, body);
  }

  @Get(":id/messages")
  @ApiZodQuery(messageListQuerySchema)
  @ApiOperation({ summary: "Messages in a conversation, newest first" })
  messages(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Query(new ZodValidationPipe(messageListQuerySchema)) query: MessageListQuery,
  ) {
    return this.chat.getMessages(userId, id, query);
  }

  @Post(":id/messages")
  @ApiZodBody(sendMessageSchema)
  @ApiOperation({
    summary: "Send a message",
    description:
      "Phone numbers, emails, WhatsApp links and UPI IDs are masked out before the message is stored.",
  })
  send(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(sendMessageSchema)) body: SendMessageInput,
  ) {
    return this.chat.sendMessage(userId, id, body);
  }

  @Post(":id/read")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Mark every message in this conversation read" })
  async markRead(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.chat.markRead(userId, id);
    return { success: true };
  }
}
