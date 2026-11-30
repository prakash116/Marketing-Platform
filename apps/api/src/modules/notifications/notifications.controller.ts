import {
  type NotificationListQuery,
  type NotificationPreferencesInput,
  notificationListQuerySchema,
  notificationPreferencesSchema,
} from "@aurevia/shared";
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { NotificationsService } from "./notifications.service";

@ApiTags("Notifications")
@ApiBearerAuth()
@Controller()
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get("notifications")
  @ApiZodQuery(notificationListQuerySchema)
  @ApiOperation({
    summary: "List notifications, newest first",
    description: "?unread=true filters to unread only.",
  })
  list(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(notificationListQuerySchema)) query: NotificationListQuery,
  ) {
    return this.notifications.list(userId, query);
  }

  @Get("notifications/unread-count")
  @ApiOperation({ summary: "Unread notification count, for the header bell badge" })
  unreadCount(@CurrentUser("id") userId: string) {
    return this.notifications.unreadCount(userId);
  }

  @Post("notifications/:id/read")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Mark one notification read" })
  async markRead(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.notifications.markRead(userId, id);
    return { success: true };
  }

  @Post("notifications/read-all")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Mark every notification read" })
  async markAllRead(@CurrentUser("id") userId: string) {
    await this.notifications.markAllRead(userId);
    return { success: true };
  }

  @Get("me/notification-preferences")
  @ApiOperation({ summary: "Which notification types this user has turned email off for" })
  getPreferences(@CurrentUser("id") userId: string) {
    return this.notifications.getPreferences(userId);
  }

  @Put("me/notification-preferences")
  @ApiZodBody(notificationPreferencesSchema)
  @ApiOperation({ summary: "Replace the set of notification types turned off for email" })
  setPreferences(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(notificationPreferencesSchema)) body: NotificationPreferencesInput,
  ) {
    return this.notifications.setPreferences(userId, body);
  }
}
