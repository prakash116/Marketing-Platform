import { OnWorkerEvent, Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { type Prisma } from "@prisma/client";
import { type Job, UnrecoverableError } from "bullmq";
import { CacheKeys } from "../../common/cache-keys";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { QUEUES } from "../../infra/queue/queue.constants";
import { RedisService } from "../../infra/redis/redis.service";
import { StorageService } from "../../infra/storage/storage.service";
import { InvalidImageError, processImage } from "./image-pipeline";
import { variantKey } from "./media.keys";
import { type MediaJobData, type MediaVariants } from "./media.service";

/** Turns an uploaded original into WebP variants, strips EXIF and marks the media READY. */
@Processor(QUEUES.MEDIA, { concurrency: 2 })
export class MediaProcessor extends WorkerHost {
  private readonly logger = new Logger(MediaProcessor.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    private readonly redis: RedisService,
  ) {
    super();
  }

  async process(job: Job<MediaJobData>): Promise<{ variants: number }> {
    const media = await this.prisma.mediaFile.findUnique({ where: { id: job.data.mediaId } });
    if (!media || media.status === "READY") return { variants: 0 };
    if (!media.purpose) throw new UnrecoverableError("Media has no purpose");

    const original = await this.storage.getBuffer(media.key);
    let result;
    try {
      result = await processImage(original, media.purpose);
    } catch (err) {
      // Bad input will never succeed: fail now instead of retrying.
      if (err instanceof InvalidImageError) throw new UnrecoverableError(err.message);
      throw err;
    }

    const variants: MediaVariants = {};
    for (const v of result.variants) {
      const key = variantKey({ ...media, purpose: media.purpose }, v.name);
      await this.storage.put(
        key,
        v.buffer,
        "image/webp",
        media.isPrivate ? "private, no-store" : undefined,
      );
      variants[v.name] = { key, width: v.width, height: v.height };
    }

    await this.prisma.mediaFile.update({
      where: { id: media.id },
      data: {
        status: "READY",
        width: result.original.width,
        height: result.original.height,
        variants: variants as Prisma.InputJsonObject,
        error: null,
      },
    });
    await this.invalidatePublicProfile(media.ownerId);
    this.logger.log(
      `Media ${media.id} (${media.purpose}) ready: ${result.variants.length} variant(s)`,
    );
    return { variants: result.variants.length };
  }

  @OnWorkerEvent("failed")
  async onFailed(job: Job<MediaJobData> | undefined, err: Error): Promise<void> {
    if (!job) return;
    const final = err instanceof UnrecoverableError || job.attemptsMade >= (job.opts.attempts ?? 1);
    this.logger.warn(
      `Media ${job.data.mediaId} failed (attempt ${job.attemptsMade}): ${err.message}`,
    );
    if (!final) return;
    await this.prisma.mediaFile
      .update({
        where: { id: job.data.mediaId },
        data: { status: "FAILED", error: err.message.slice(0, 500) },
      })
      .catch(() => undefined);
  }

  /** The public profile embeds media URLs; drop its cache once images become available. */
  private async invalidatePublicProfile(ownerId: string): Promise<void> {
    const profile = await this.prisma.creatorProfile.findUnique({
      where: { userId: ownerId },
      select: { username: true },
    });
    if (profile?.username) await this.redis.cacheDel(CacheKeys.publicCreator(profile.username));
  }
}
