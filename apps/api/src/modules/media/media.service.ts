import {
  ErrorCode,
  MEDIA_MAX_BYTES,
  type MediaPurpose,
  type MediaView,
  type PresignMediaInput,
  type PresignMediaResponse,
} from "@aurevia/shared";
import { InjectQueue } from "@nestjs/bullmq";
import { HttpStatus, Injectable } from "@nestjs/common";
import { type MediaFile, type Prisma } from "@prisma/client";
import { Queue } from "bullmq";
import { AppException } from "../../common/exceptions/app.exception";
import { newId } from "../../common/utils/ids";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { QUEUES } from "../../infra/queue/queue.constants";
import { StorageService } from "../../infra/storage/storage.service";
import { originalKey } from "./media.keys";

export interface MediaJobData {
  mediaId: string;
}

export interface MediaVariants {
  main?: { key: string; width: number; height: number };
  thumb?: { key: string; width: number; height: number };
}

const UPLOAD_URL_TTL_SECONDS = 600;
const SIGNED_URL_TTL_SECONDS = 300;

/**
 * Direct-to-S3 uploads: presign → client PUTs the file → complete → worker makes WebP versions.
 */
@Injectable()
export class MediaService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
    @InjectQueue(QUEUES.MEDIA) private readonly queue: Queue<MediaJobData>,
  ) {}

  async presign(userId: string, input: PresignMediaInput): Promise<PresignMediaResponse> {
    const id = newId();
    const key = originalKey(userId, input.purpose, id, input.contentType);
    const upload = await this.storage.createPresignedUpload({
      key,
      contentType: input.contentType,
      sizeBytes: input.sizeBytes,
      maxBytes: MEDIA_MAX_BYTES[input.purpose],
      expiresInSeconds: UPLOAD_URL_TTL_SECONDS,
    });
    await this.prisma.mediaFile.create({
      data: {
        id,
        ownerId: userId,
        key,
        mimeType: input.contentType,
        sizeBytes: input.sizeBytes,
        purpose: input.purpose,
        isPrivate: input.purpose === "VERIFICATION",
        status: "UPLOADING",
      },
    });
    return {
      mediaId: id,
      method: "PUT",
      uploadUrl: upload.url,
      headers: upload.headers,
      expiresIn: UPLOAD_URL_TTL_SECONDS,
    };
  }

  /** The client finished the PUT: check the object, then queue processing. Idempotent. */
  async complete(userId: string, mediaId: string): Promise<MediaView> {
    const media = await this.findOwned(userId, mediaId);
    if (media.status !== "UPLOADING") return this.toView(media);

    const head = await this.storage.head(media.key);
    if (!head) {
      throw new AppException(
        HttpStatus.CONFLICT,
        ErrorCode.MEDIA_NOT_UPLOADED,
        "The file has not been uploaded yet",
      );
    }
    if (head.sizeBytes !== media.sizeBytes) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.MEDIA_INVALID,
        "Uploaded file size does not match",
      );
    }
    const updated = await this.prisma.mediaFile.update({
      where: { id: media.id },
      data: { status: "PENDING" },
    });
    // jobId = mediaId: completing twice never queues two jobs.
    await this.queue.add("process", { mediaId: media.id }, { jobId: media.id });
    return this.toView(updated);
  }

  async get(userId: string, mediaId: string): Promise<MediaView> {
    return this.toView(await this.findOwned(userId, mediaId));
  }

  /**
   * For feature modules attaching media to something (avatar, sample, verification):
   * must belong to the user, have the right purpose, and be uploaded (processing is fine).
   */
  async assertUsable(
    userId: string,
    mediaIds: string[],
    purpose: MediaPurpose,
    tx: Prisma.TransactionClient = this.prisma,
  ): Promise<MediaFile[]> {
    const unique = [...new Set(mediaIds)];
    const media = await tx.mediaFile.findMany({ where: { id: { in: unique }, ownerId: userId } });
    const bad = unique.filter((id) => {
      const m = media.find((x) => x.id === id);
      return !m || m.purpose !== purpose || m.status === "UPLOADING" || m.status === "FAILED";
    });
    if (bad.length) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.MEDIA_INVALID,
        `Media must be your own uploaded ${purpose.toLowerCase()} image`,
        bad.map((id) => ({
          path: "mediaId",
          message: `invalid media ${id}`,
          code: "invalid_value",
        })),
      );
    }
    return media;
  }

  /** Public CDN URL of a processed variant (null while processing, or for private media). */
  publicUrl(
    media: Pick<MediaFile, "status" | "isPrivate" | "variants"> | null | undefined,
    variant: "main" | "thumb" = "main",
  ): string | null {
    if (!media || media.status !== "READY" || media.isPrivate) return null;
    const v = (media.variants as MediaVariants | null)?.[variant];
    return v ? this.storage.getPublicUrl(v.key) : null;
  }

  /** Short-lived signed URL (admins viewing private verification screenshots). */
  async signedUrl(media: Pick<MediaFile, "key" | "status" | "variants">): Promise<string> {
    const processed = (media.variants as MediaVariants | null)?.main?.key;
    return this.storage.createPresignedDownload(
      media.status === "READY" && processed ? processed : media.key,
      SIGNED_URL_TTL_SECONDS,
    );
  }

  toView(media: MediaFile): MediaView {
    return {
      id: media.id,
      purpose: media.purpose,
      status: media.status,
      mimeType: media.mimeType,
      sizeBytes: media.sizeBytes,
      width: media.width,
      height: media.height,
      url: this.publicUrl(media),
      thumbUrl: this.publicUrl(media, "thumb"),
    };
  }

  private async findOwned(userId: string, mediaId: string): Promise<MediaFile> {
    const media = await this.prisma.mediaFile.findFirst({
      where: { id: mediaId, ownerId: userId },
    });
    if (!media)
      throw new AppException(HttpStatus.NOT_FOUND, ErrorCode.NOT_FOUND, "Media not found");
    return media;
  }
}
