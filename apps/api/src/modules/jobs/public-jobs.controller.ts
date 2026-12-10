import { type PublicJobListQuery, publicJobListQuerySchema } from "@aurevia/shared";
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
    summary: "Public job page by id or `<id>-<title-slug>`, with the viewer's apply state",
  })
  async detail(
    @Param("slug") slug: string,
    @Meta() meta: RequestMeta,
    @CurrentUser("id") viewerUserId?: string,
  ) {
    const job = await this.publicJobs.detail(slug, viewerUserId);
    await this.stats.recordView(job.id, meta, viewerUserId);
    return job;
  }
}
