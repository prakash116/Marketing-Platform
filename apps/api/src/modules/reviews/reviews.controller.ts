import {
  type MyReviewsQuery,
  myReviewsQuerySchema,
  type ReviewBusinessInput,
  type ReviewCreatorInput,
  reviewBusinessSchema,
  reviewCreatorSchema,
  UserRole,
} from "@aurevia/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { ReviewsService } from "./reviews.service";

@ApiTags("Reviews")
@ApiBearerAuth()
@Controller("contracts/:id")
export class ReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Post("review-creator")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.BUSINESS)
  @ApiZodBody(reviewCreatorSchema)
  @ApiOperation({ summary: "Business reviews the creator after an approved contract" })
  async reviewCreator(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(reviewCreatorSchema)) body: ReviewCreatorInput,
  ) {
    await this.reviews.reviewCreator(userId, id, body);
    return { success: true };
  }

  @Post("review-business")
  @HttpCode(HttpStatus.OK)
  @Roles(UserRole.CREATOR)
  @ApiZodBody(reviewBusinessSchema)
  @ApiOperation({ summary: "Creator reviews the business after an approved contract" })
  async reviewBusiness(
    @CurrentUser("id") userId: string,
    @Param("id", idParam) id: string,
    @Body(new ZodValidationPipe(reviewBusinessSchema)) body: ReviewBusinessInput,
  ) {
    await this.reviews.reviewBusiness(userId, id, body);
    return { success: true };
  }

  @Get("reviews")
  @Roles(UserRole.BUSINESS, UserRole.CREATOR)
  @ApiOperation({ summary: "Both reviews of this contract (either party)" })
  forContract(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.reviews.forContract(userId, id);
  }
}

/** T26: reviews I received / gave, for the business and creator Reviews screens. */
@ApiTags("Reviews")
@ApiBearerAuth()
@Controller()
export class MyReviewsController {
  constructor(private readonly reviews: ReviewsService) {}

  @Get("businesses/me/reviews")
  @Roles(UserRole.BUSINESS)
  @ApiZodQuery(myReviewsQuerySchema)
  @ApiOperation({ summary: "Reviews creators wrote about my business, or reviews I gave" })
  business(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(myReviewsQuerySchema)) query: MyReviewsQuery,
  ) {
    return this.reviews.mine(userId, "business", query);
  }

  @Get("businesses/me/reviews/summary")
  @Roles(UserRole.BUSINESS)
  @ApiOperation({ summary: "Rating breakdown, reviews given and contracts still to review" })
  businessSummary(@CurrentUser("id") userId: string) {
    return this.reviews.summary(userId, "business");
  }

  @Get("creators/me/reviews")
  @Roles(UserRole.CREATOR)
  @ApiZodQuery(myReviewsQuerySchema)
  @ApiOperation({ summary: "Reviews businesses wrote about me, or reviews I gave" })
  creator(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(myReviewsQuerySchema)) query: MyReviewsQuery,
  ) {
    return this.reviews.mine(userId, "creator", query);
  }

  @Get("creators/me/reviews/summary")
  @Roles(UserRole.CREATOR)
  @ApiOperation({ summary: "Rating breakdown, reviews given and contracts still to review" })
  creatorSummary(@CurrentUser("id") userId: string) {
    return this.reviews.summary(userId, "creator");
  }
}
