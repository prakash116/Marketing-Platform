import { type PublicJobListQuery, publicJobListQuerySchema } from "@aurevia/shared";
import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Public } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodQuery } from "../../common/swagger/zod-openapi";
import { PublicJobsService } from "./public-jobs.service";

@ApiTags("Public")
@Public()
@Controller("public/jobs")
export class PublicJobsController {
  constructor(private readonly publicJobs: PublicJobsService) {}

  @Get()
  @ApiZodQuery(publicJobListQuerySchema)
  @ApiOperation({ summary: "Public jobs board (no login): open jobs with filters and sorting" })
  list(@Query(new ZodValidationPipe(publicJobListQuerySchema)) query: PublicJobListQuery) {
    return this.publicJobs.list(query);
  }

  @Get(":slug")
  @ApiOperation({
    summary: "Public job page by id or `<id>-<title-slug>`, with the viewer's apply state",
  })
  detail(@Param("slug") slug: string, @CurrentUser("id") viewerUserId?: string) {
    return this.publicJobs.detail(slug, viewerUserId);
  }
}
