import { UserRole, creatorSearchQuerySchema, type CreatorSearchQuery } from "@aurevia/shared";
import { Controller, Get, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { Paginated } from "../../common/utils/pagination";
import { CreatorSearchService } from "./creator-search.service";

@ApiTags("Creator search")
@ApiBearerAuth()
@Roles(UserRole.BUSINESS)
@Controller("creators")
export class CreatorSearchController {
  constructor(private readonly search: CreatorSearchService) {}

  @Get("search")
  @ApiOperation({ summary: "Faceted creator search for businesses (card data only)" })
  async run(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(creatorSearchQuerySchema)) query: CreatorSearchQuery,
  ) {
    const page = await this.search.search(query);
    return new Paginated(await this.search.withMessagePermission(userId, page.items), page.meta);
  }
}
