import { type FeaturedReviewsQuery, featuredReviewsQuerySchema } from "@aurevia/shared";
import { Controller, Get, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Public } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodQuery } from "../../common/swagger/zod-openapi";
import { LandingService } from "./landing.service";

@ApiTags("Public")
@Public()
@Controller("public")
export class PublicLandingController {
  constructor(private readonly landing: LandingService) {}

  @Get("stats")
  @ApiOperation({
    summary: "Landing page counters",
    description:
      "Active creators and businesses, jobs posted and ₹ paid out (paise). Cached 10 minutes.",
  })
  stats() {
    return this.landing.stats();
  }

  @Get("pricing")
  @ApiOperation({
    summary: "Current platform rates",
    description:
      "Platform fee, GST on the fee, creator commission and TDS as percentages. Cached 5 minutes.",
  })
  pricing() {
    return this.landing.pricing();
  }

  @Get("reviews/featured")
  @ApiOperation({
    summary: "Featured 5-star reviews",
    description: "Only reviews the creator agreed to feature; no private fields. Cached 5 minutes.",
  })
  @ApiZodQuery(featuredReviewsQuerySchema)
  reviews(@Query(new ZodValidationPipe(featuredReviewsQuerySchema)) query: FeaturedReviewsQuery) {
    return this.landing.featuredReviews(query.limit);
  }

  @Get("testimonials")
  @ApiOperation({ summary: "Published testimonials in display order (cached 10 minutes)" })
  testimonials() {
    return this.landing.testimonials();
  }
}
