import {
  type CursorQuery,
  cursorQuerySchema,
  ErrorCode,
  type SavedJobItem,
  UserRole,
} from "@aurevia/shared";
import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Injectable,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { AppException } from "../../common/exceptions/app.exception";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodQuery } from "../../common/swagger/zod-openapi";
import { Paginated } from "../../common/utils/pagination";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { idParam } from "../media/media.controller";
import { publicJobInclude, PublicJobsService } from "./public-jobs.service";

/** Upper bound for the saved-ids lookup (cards show a filled bookmark for these). */
const SAVED_IDS_MAX = 500;

@Injectable()
export class SavedJobsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly publicJobs: PublicJobsService,
  ) {}

  private async creatorId(userId: string): Promise<string> {
    const creator = await this.prisma.creatorProfile.findUnique({
      where: { userId },
      select: { id: true },
    });
    if (!creator) {
      throw new AppException(
        HttpStatus.NOT_FOUND,
        ErrorCode.PROFILE_NOT_FOUND,
        "Profile not found",
      );
    }
    return creator.id;
  }

  async save(userId: string, jobId: string): Promise<void> {
    const creatorId = await this.creatorId(userId);
    const job = await this.prisma.job.findFirst({
      where: { id: jobId, status: { notIn: ["DRAFT", "CANCELLED"] } },
      select: { id: true },
    });
    if (!job) {
      throw new AppException(HttpStatus.NOT_FOUND, ErrorCode.PROFILE_NOT_FOUND, "Job not found");
    }
    // Saving twice is harmless.
    await this.prisma.savedJob.upsert({
      where: { creatorId_jobId: { creatorId, jobId } },
      create: { creatorId, jobId },
      update: {},
    });
  }

  async unsave(userId: string, jobId: string): Promise<void> {
    const creatorId = await this.creatorId(userId);
    await this.prisma.savedJob.deleteMany({ where: { creatorId, jobId } });
  }

  /** Ids of every saved job (newest first), so job cards can show their bookmark state. */
  async ids(userId: string): Promise<string[]> {
    const creatorId = await this.creatorId(userId);
    const rows = await this.prisma.savedJob.findMany({
      where: { creatorId },
      select: { jobId: true },
      orderBy: { createdAt: "desc" },
      take: SAVED_IDS_MAX,
    });
    return rows.map((r) => r.jobId);
  }

  /** Newest saves first; the cursor is the job id of the last item. */
  async list(userId: string, query: CursorQuery) {
    const creatorId = await this.creatorId(userId);
    const limit = query.limit;
    const rows = await this.prisma.savedJob.findMany({
      where: { creatorId },
      include: { job: { include: publicJobInclude } },
      orderBy: [{ createdAt: "desc" }, { jobId: "asc" }],
      take: limit + 1,
      ...(query.cursor
        ? { cursor: { creatorId_jobId: { creatorId, jobId: query.cursor } }, skip: 1 }
        : {}),
    });
    const page = rows.slice(0, limit);
    const hasMore = rows.length > limit;
    const cards = await this.publicJobs.toCards(page.map((r) => r.job));
    return new Paginated<SavedJobItem>(
      page.map((r, i) => ({
        // toCards keeps the order of its input, so cards[i] is r.job.
        ...cards[i]!,
        status: r.job.status,
        savedAt: r.createdAt.toISOString(),
      })),
      { limit, nextCursor: hasMore ? (page[page.length - 1]?.jobId ?? null) : null, hasMore },
    );
  }
}

@ApiTags("Jobs")
@ApiBearerAuth()
@Roles(UserRole.CREATOR)
@Controller()
export class SavedJobsController {
  constructor(private readonly saved: SavedJobsService) {}

  @Post("jobs/:id/save")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Bookmark a job" })
  async save(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.saved.save(userId, id);
    return { saved: true };
  }

  @Delete("jobs/:id/save")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Remove a bookmark" })
  async unsave(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.saved.unsave(userId, id);
    return { saved: false };
  }

  @Get("creators/me/saved-jobs/ids")
  @ApiOperation({ summary: "Ids of my saved jobs (for bookmark state on job cards)" })
  ids(@CurrentUser("id") userId: string) {
    return this.saved.ids(userId);
  }

  @Get("creators/me/saved-jobs")
  @ApiZodQuery(cursorQuerySchema)
  @ApiOperation({ summary: "My saved jobs, newest first" })
  list(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(cursorQuerySchema)) query: CursorQuery,
  ) {
    return this.saved.list(userId, query);
  }
}
