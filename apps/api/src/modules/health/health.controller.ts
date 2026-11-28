import { Controller, Get, Headers } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { Public } from "../../common/decorators";
import { ConfigService } from "../../config/config.service";
import { HealthService } from "./health.service";

@ApiTags("Health")
@Public()
@SkipThrottle()
@Controller("health")
export class HealthController {
  constructor(
    private readonly health: HealthService,
    private readonly config: ConfigService,
  ) {}

  @Get()
  @ApiOperation({ summary: "Liveness: the process is up (no dependency checks)" })
  live() {
    return this.health.liveness();
  }

  /**
   * The load balancer only needs the status code. The per-dependency detail
   * (which component is down, its error text and latency) is an internal
   * diagnostic: it names infrastructure and would help an attacker map it, so it
   * is returned only to a caller holding HEALTH_INTERNAL_TOKEN.
   */
  @Get("ready")
  @ApiOperation({
    summary: "Readiness: database, Redis and S3 are reachable (503 otherwise)",
    description:
      "Public callers get { status } only. Send x-internal-token: $HEALTH_INTERNAL_TOKEN for per-dependency detail.",
  })
  async ready(@Headers("x-internal-token") internalToken?: string) {
    const expected = this.config.get("HEALTH_INTERNAL_TOKEN");
    const detailed = Boolean(expected) && internalToken === expected;
    return this.health.readiness({ detailed });
  }
}
