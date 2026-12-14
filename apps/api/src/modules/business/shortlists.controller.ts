import {
  UserRole,
  addShortlistItemSchema,
  createShortlistSchema,
  shortlistListQuerySchema,
  updateShortlistItemSchema,
  type AddShortlistItemInput,
  type CreateShortlistInput,
  type ShortlistListQuery,
  type UpdateShortlistItemInput,
} from "@aurevia/shared";
import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { ShortlistsService } from "./shortlists.service";

@ApiTags("Shortlists")
@ApiBearerAuth()
@Roles(UserRole.BUSINESS)
@Controller("businesses/me/shortlists")
export class ShortlistsController {
  constructor(private readonly shortlists: ShortlistsService) {}

  @Get()
  @ApiZodQuery(shortlistListQuerySchema)
  @ApiOperation({ summary: "My shortlists with creator counts (+ hasCreator for ?creatorId=)" })
  list(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(shortlistListQuerySchema)) query: ShortlistListQuery,
  ) {
    return this.shortlists.list(userId, query.creatorId);
  }

  @Post()
  @ApiZodBody(createShortlistSchema)
  @ApiOperation({ summary: "Create a shortlist (max 20)" })
  create(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(createShortlistSchema)) body: CreateShortlistInput,
  ) {
    return this.shortlists.create(userId, body);
  }

  @Get(":id")
  @ApiOperation({ summary: "Shortlist detail with creator cards" })
  detail(@CurrentUser("id") userId: string, @Param("id") id: string) {
    return this.shortlists.detail(userId, id);
  }

  @Patch(":id")
  @ApiZodBody(createShortlistSchema)
  @ApiOperation({ summary: "Rename a shortlist" })
  rename(
    @CurrentUser("id") userId: string,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(createShortlistSchema)) body: CreateShortlistInput,
  ) {
    return this.shortlists.rename(userId, id, body);
  }

  @Delete(":id")
  @HttpCode(204)
  @ApiOperation({ summary: "Delete a shortlist" })
  remove(@CurrentUser("id") userId: string, @Param("id") id: string) {
    return this.shortlists.remove(userId, id);
  }

  @Post(":id/items")
  @ApiZodBody(addShortlistItemSchema)
  @ApiOperation({ summary: "Add a creator (max 200 per list)" })
  addItem(
    @CurrentUser("id") userId: string,
    @Param("id") id: string,
    @Body(new ZodValidationPipe(addShortlistItemSchema)) body: AddShortlistItemInput,
  ) {
    return this.shortlists.addItem(userId, id, body);
  }

  @Patch(":id/items/:creatorId")
  @ApiZodBody(updateShortlistItemSchema)
  @ApiOperation({ summary: "Update the note on a shortlisted creator" })
  updateNote(
    @CurrentUser("id") userId: string,
    @Param("id") id: string,
    @Param("creatorId") creatorId: string,
    @Body(new ZodValidationPipe(updateShortlistItemSchema)) body: UpdateShortlistItemInput,
  ) {
    return this.shortlists.updateNote(userId, id, creatorId, body.note);
  }

  @Delete(":id/items/:creatorId")
  @HttpCode(204)
  @ApiOperation({ summary: "Remove a creator from the shortlist" })
  removeItem(
    @CurrentUser("id") userId: string,
    @Param("id") id: string,
    @Param("creatorId") creatorId: string,
  ) {
    return this.shortlists.removeItem(userId, id, creatorId);
  }
}
