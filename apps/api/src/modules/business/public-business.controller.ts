import { Controller, Get, Param } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Public } from "../../common/decorators";
import { PublicBusinessService } from "./public-business.service";

@ApiTags("Public")
@Public()
@Controller()
export class PublicBusinessController {
  constructor(private readonly publicBusiness: PublicBusinessService) {}

  @Get("public/businesses/:slug/viewer")
  @ApiOperation({
    summary: "How the signed-in viewer relates to this business (no view counted)",
    description:
      "isSelf, role, connection status and canMessage. Anonymous callers get the logged-out state.",
  })
  viewer(@Param("slug") slug: string, @CurrentUser("id") viewerUserId?: string) {
    return this.publicBusiness.viewerFor(slug, viewerUserId);
  }

  @Get("public/businesses/:slug")
  @ApiOperation({
    summary: "Public business profile by slug",
    description:
      "Logo, cover, about, socials, stats, open jobs, collaborations, reviews and connections. Never returns private fields (street address, billing, GSTIN).",
  })
  getProfile(@Param("slug") slug: string, @CurrentUser("id") viewerUserId?: string) {
    return this.publicBusiness.getProfile(slug, viewerUserId);
  }
}
