import {
  UserRole,
  createOfferSchema,
  offerListQuerySchema,
  type CreateOfferInput,
  type OfferListQuery,
} from "@aurevia/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { OffersService } from "./offers.service";

@ApiTags("Offers")
@ApiBearerAuth()
@Controller()
export class OffersController {
  constructor(private readonly offers: OffersService) {}

  @Post("offers")
  @Roles(UserRole.BUSINESS)
  @ApiZodBody(createOfferSchema)
  @ApiOperation({ summary: "Send a direct offer to a creator (no job post)" })
  create(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(createOfferSchema)) body: CreateOfferInput,
  ) {
    return this.offers.create(userId, body);
  }

  @Get("businesses/me/offers")
  @Roles(UserRole.BUSINESS)
  @ApiZodQuery(offerListQuerySchema)
  @ApiOperation({ summary: "Offers I've sent" })
  listForBusiness(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(offerListQuerySchema)) query: OfferListQuery,
  ) {
    return this.offers.listForBusiness(userId, query);
  }

  @Get("businesses/me/offers/counts")
  @Roles(UserRole.BUSINESS)
  @ApiOperation({ summary: "How many sent offers are pending, accepted and closed" })
  countsForBusiness(@CurrentUser("id") userId: string) {
    return this.offers.countsForBusiness(userId);
  }

  @Post("offers/:id/withdraw")
  @Roles(UserRole.BUSINESS)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Withdraw a pending offer" })
  withdraw(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.offers.withdraw(userId, id);
  }

  @Get("creators/me/offers")
  @Roles(UserRole.CREATOR)
  @ApiZodQuery(offerListQuerySchema)
  @ApiOperation({ summary: "Offers I've received" })
  listForCreator(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(offerListQuerySchema)) query: OfferListQuery,
  ) {
    return this.offers.listForCreator(userId, query);
  }

  @Get("creators/me/offers/counts")
  @Roles(UserRole.CREATOR)
  @ApiOperation({ summary: "How many received offers are pending, accepted and closed" })
  countsForCreator(@CurrentUser("id") userId: string) {
    return this.offers.countsForCreator(userId);
  }

  @Post("offers/:id/accept")
  @Roles(UserRole.CREATOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Accept an offer (creates a contract awaiting payment)" })
  accept(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.offers.accept(userId, id);
  }

  @Post("offers/:id/decline")
  @Roles(UserRole.CREATOR)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Decline an offer" })
  decline(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.offers.decline(userId, id);
  }
}
