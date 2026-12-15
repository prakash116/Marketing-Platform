import {
  type FeaturedCreatorsQuery,
  featuredCreatorsQuerySchema,
  type PublicCreatorListQuery,
  publicCreatorListQuerySchema,
  usernameQuerySchema,
} from "@aurevia/shared";
import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Public } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodQuery } from "../../common/swagger/zod-openapi";
import { Meta, type RequestMeta } from "../../common/utils/request-meta";
import { PublicCreatorsService } from "./public-creators.service";

const usernameParam = new ZodValidationPipe(usernameQuerySchema.shape.u);

@ApiTags("Public")
@Public()
@Controller()
export class PublicCreatorsController {
  constructor(private readonly publicCreators: PublicCreatorsService) {}

  @Get("public/creators")
  @ApiOperation({ summary: "Browse active creator profiles" })
  @ApiZodQuery(publicCreatorListQuerySchema)
  list(@Query(new ZodValidationPipe(publicCreatorListQuerySchema)) query: PublicCreatorListQuery) {
    return this.publicCreators.list(query);
  }

  // Declared before ":username" so "featured" is never read as a username.
  @Get("public/creators/featured")
  @ApiOperation({
    summary: "Creators featured on the landing page",
    description:
      "ACTIVE creators with a photo and at least one rate: verified first, then by rating and reach. Cached 5 minutes.",
  })
  @ApiZodQuery(featuredCreatorsQuerySchema)
  featured(
    @Query(new ZodValidationPipe(featuredCreatorsQuerySchema)) query: FeaturedCreatorsQuery,
  ) {
    return this.publicCreators.featured(query.limit);
  }

  @Get("public/creators/:username/viewer")
  @ApiOperation({
    summary: "How the signed-in viewer relates to this creator (no view recorded)",
    description:
      "isSelf, role, connection status and canMessage. Anonymous callers get the logged-out state.",
  })
  viewer(
    @Param("username", usernameParam) username: string,
    @CurrentUser("id") viewerUserId?: string,
  ) {
    return this.publicCreators.viewerFor(username, viewerUserId);
  }

  @Get("public/creators/:username")
  @ApiOperation({
    summary: "Public creator profile",
    description:
      "Only ACTIVE creators. Includes the rate card; never phone, email, payout or date of birth. Cached 10 minutes.",
  })
  profile(
    @Param("username", usernameParam) username: string,
    @Meta() meta: RequestMeta,
    @CurrentUser("id") viewerUserId?: string,
  ) {
    return this.publicCreators.getProfile(username, meta, viewerUserId);
  }

  @Get("lookups")
  @ApiOperation({
    summary: "Lookup lists for forms",
    description:
      "Creator types, categories, cities, languages, platforms and deliverables. Cached 1 hour.",
  })
  lookups() {
    return this.publicCreators.lookups();
  }
}
