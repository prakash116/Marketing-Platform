import { ALLOWED_IMAGE_TYPES, ErrorCode, MAX_IMAGE_BYTES } from "@aurevia/shared";
import {
  GetObjectCommand,
  HeadBucketCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { HttpStatus, Injectable, type OnApplicationShutdown } from "@nestjs/common";
import { ConfigService } from "../../config/config.service";
import { AppException } from "../../common/exceptions/app.exception";
import { newId } from "../../common/utils/ids";

export interface PresignedUploadInput {
  key: string;
  contentType: string;
  /** Exact size the client will upload. It is signed, so S3 rejects any other size. */
  sizeBytes: number;
  /** Upper bound for this upload type. Defaults to 5 MB (images). */
  maxBytes?: number;
  allowedTypes?: readonly string[];
  expiresInSeconds?: number;
}

export interface PresignedUpload {
  method: "PUT";
  url: string;
  key: string;
  /** Headers the client must send with the PUT, exactly as given. */
  headers: Record<string, string>;
  expiresAt: string;
  publicUrl: string;
}

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/**
 * S3 access. In dev it points at MinIO (`S3_ENDPOINT` + path-style). In production leave
 * `S3_ENDPOINT` and the access keys empty: the SDK then uses real S3 and the EC2 instance role.
 */
@Injectable()
export class StorageService implements OnApplicationShutdown {
  readonly client: S3Client;
  readonly bucket: string;
  private readonly cdnUrl: string;

  constructor(config: ConfigService) {
    const accessKeyId = config.get("S3_ACCESS_KEY_ID");
    const secretAccessKey = config.get("S3_SECRET_ACCESS_KEY");
    this.bucket = config.get("S3_BUCKET_MEDIA");
    this.cdnUrl = config.get("MEDIA_CDN_URL").replace(/\/+$/, "");
    this.client = new S3Client({
      region: config.get("AWS_REGION"),
      endpoint: config.get("S3_ENDPOINT"),
      forcePathStyle: config.get("S3_FORCE_PATH_STYLE"),
      credentials: accessKeyId && secretAccessKey ? { accessKeyId, secretAccessKey } : undefined,
    });
  }

  /** `media/<ownerId>/<id>.<ext>` */
  buildKey(ownerId: string, contentType: string, folder = "media"): string {
    const ext = EXTENSIONS[contentType] ?? "bin";
    return `${folder}/${ownerId}/${newId()}.${ext}`;
  }

  async createPresignedUpload(input: PresignedUploadInput): Promise<PresignedUpload> {
    const maxBytes = input.maxBytes ?? MAX_IMAGE_BYTES;
    const allowedTypes = input.allowedTypes ?? ALLOWED_IMAGE_TYPES;
    const expiresIn = input.expiresInSeconds ?? 300;

    if (!allowedTypes.includes(input.contentType)) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.VALIDATION_ERROR,
        `Unsupported file type. Allowed: ${allowedTypes.join(", ")}`,
        [{ path: "contentType", message: "unsupported type", code: "invalid_value" }],
      );
    }
    if (!Number.isInteger(input.sizeBytes) || input.sizeBytes <= 0 || input.sizeBytes > maxBytes) {
      throw new AppException(
        HttpStatus.UNPROCESSABLE_ENTITY,
        ErrorCode.VALIDATION_ERROR,
        `File must be between 1 byte and ${Math.floor(maxBytes / 1024 / 1024)} MB`,
        [{ path: "sizeBytes", message: `must be <= ${maxBytes}`, code: "too_big" }],
      );
    }

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: input.key,
      ContentType: input.contentType,
      ContentLength: input.sizeBytes,
    });
    const url = await getSignedUrl(this.client, command, {
      expiresIn,
      signableHeaders: new Set(["content-type", "content-length"]),
    });
    return {
      method: "PUT",
      url,
      key: input.key,
      headers: { "Content-Type": input.contentType, "Content-Length": String(input.sizeBytes) },
      expiresAt: new Date(Date.now() + expiresIn * 1000).toISOString(),
      publicUrl: this.getPublicUrl(input.key),
    };
  }

  /** Short-lived GET URL for private objects. */
  createPresignedDownload(key: string, expiresInSeconds = 300): Promise<string> {
    return getSignedUrl(this.client, new GetObjectCommand({ Bucket: this.bucket, Key: key }), {
      expiresIn: expiresInSeconds,
    });
  }

  /** Public URL via CloudFront (`MEDIA_CDN_URL`). */
  getPublicUrl(key: string): string {
    return `${this.cdnUrl}/${key.split("/").map(encodeURIComponent).join("/")}`;
  }

  /** Used by readiness checks. */
  async checkBucket(): Promise<void> {
    await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
  }

  onApplicationShutdown(): void {
    this.client.destroy();
  }
}
