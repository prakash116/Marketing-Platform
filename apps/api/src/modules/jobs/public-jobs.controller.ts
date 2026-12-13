import { jobIdFromSlug, type PublicJobListQuery, publicJobListQuerySchema } from "@aurevia/shared";
import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Public } from "../../common/decorators";
import { Meta, type RequestMeta } from "../../common/utils/request-meta";
import { JobStatsService } from "./job-stats.service";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodQuery } from "../../common/swagger/zod-openapi";
import { PublicJobsService } from "./public-jobs.service";

@ApiTags("Public")
@Public()
@Controller("public/jobs")
export class PublicJobsController {
  constructor(
    private readonly publicJobs: PublicJobsService,
    private readonly stats: JobStatsService,
  ) {}

  @Get()
  @ApiZodQuery(publicJobListQuerySchema)
  @ApiOperation({ summary: "Public jobs board (no login): open jobs with filters and sorting" })
  list(@Query(new ZodValidationPipe(publicJobListQuerySchema)) query: PublicJobListQuery) {
    return this.publicJobs.list(query);
  }

  @Get(":slug")
  @ApiOperation({
    summary:
      "Public job page by id or `<id>-<title-slug>`. Server-rendered pages call this without a token; " +
      "the visitor’s state and the view count come from /viewer.",
  })
  detail(@Param("slug") slug: string, @CurrentUser("id") viewerUserId?: string) {
    return this.publicJobs.detail(slug, viewerUserId);
  }

  @Get(":slug/viewer")
  @ApiOperation({
    summary:
      "The visitor’s state on a job page (owner, can apply, applied, saved). Called by the browser, " +
      "so it also counts the unique view (the owner’s own views are excluded).",
  })
  async viewer(
    @Param("slug") slug: string,
    @Meta() meta: RequestMeta,
    @CurrentUser("id") viewerUserId?: string,
  ) {
    const viewer = await this.publicJobs.viewerFor(slug, viewerUserId);
    await this.stats.recordView(jobIdFromSlug(slug), meta, viewerUserId);
    return viewer;
  }

  @Get(":slug/similar")
  @ApiOperation({ summary: "Up to 4 other open jobs like this one" })
  similar(@Param("slug") slug: string) {
    return this.publicJobs.similar(slug);
  }
}
