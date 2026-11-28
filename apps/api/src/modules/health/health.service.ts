import { ErrorCode } from "@aurevia/shared";
import { HttpStatus, Injectable, Logger } from "@nestjs/common";
import { AppException } from "../../common/exceptions/app.exception";
import { withTimeout } from "../../common/utils/with-timeout";
import { PrismaService } from "../../infra/prisma/prisma.service";
import { RedisService } from "../../infra/redis/redis.service";
import { StorageService } from "../../infra/storage/storage.service";

export interface DependencyCheck {
  status: "up" | "down";
  latencyMs: number;
  error?: string;
}

export interface ReadinessChecks {
  database: DependencyCheck;
  redis: DependencyCheck;
  storage: DependencyCheck;
}

export interface ReadinessReport {
  status: "ok" | "error";
  /** Omitted for public callers: it names infrastructure and its failure modes. */
  checks?: ReadinessChecks;
}

export interface ReadinessOptions {
  /** Only true for a caller that presented HEALTH_INTERNAL_TOKEN. */
  detailed?: boolean;
}

const CHECK_TIMEOUT_MS = 2_000;

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
    private readonly storage: StorageService,
  ) {}

  liveness() {
    return {
      status: "ok" as const,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
    };
  }

  /** 200 with the report when everything is up; 503 (standard error format) otherwise. */
  async readiness({ detailed = false }: ReadinessOptions = {}): Promise<ReadinessReport> {
    const [database, redis, storage] = await Promise.all([
      this.check("database", () => this.prisma.$queryRaw`SELECT 1`),
      this.check("redis", () => this.redis.ping()),
      this.check("storage", () => this.storage.checkBucket()),
    ]);
    const checks = { database, redis, storage };
    const ok = Object.values(checks).every((c) => c.status === "up");
    if (!ok) {
      throw new AppException(
        HttpStatus.SERVICE_UNAVAILABLE,
        ErrorCode.SERVICE_UNAVAILABLE,
        "One or more dependencies are unavailable",
        // The status code already tells a monitor it is not ready; the detail of
        // which dependency failed, and why, stays internal.
        (detailed ? { status: "error", checks } : { status: "error" }) satisfies ReadinessReport,
      );
    }
    return detailed ? { status: "ok", checks } : { status: "ok" };
  }

  private async check(name: string, fn: () => Promise<unknown>): Promise<DependencyCheck> {
    const started = performance.now();
    try {
      await withTimeout(fn(), CHECK_TIMEOUT_MS);
      return { status: "up", latencyMs: Math.round(performance.now() - started) };
    } catch (err) {
      const error = err instanceof Error ? err.message || err.name : String(err);
      this.logger.warn(`Readiness check "${name}" failed: ${error}`);
      return { status: "down", latencyMs: Math.round(performance.now() - started), error };
    }
  }
}
