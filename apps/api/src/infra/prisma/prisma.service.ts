import { Injectable, Logger, type OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";
import { ConfigService } from "../../config/config.service";

/**
 * Connects lazily on the first query, so liveness checks keep working while Postgres is down.
 * Readiness (`/health/ready`) is what reports DB availability.
 */
@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);

  constructor(config: ConfigService) {
    super({
      adapter: new PrismaPg({ connectionString: config.get("DATABASE_URL") }),
      log: ["warn", "error"],
      errorFormat: config.isProduction ? "minimal" : "colorless",
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    this.logger.log("Prisma disconnected");
  }
}
