import { Controller, Get } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { SkipThrottle } from "@nestjs/throttler";
import { Public } from "../../common/decorators";
import { HealthService } from "./health.service";

@ApiTags("health")
@Public()
@SkipThrottle()
@Controller("health")
export class HealthController {
  constructor(private readonly health: HealthService) {}

  @Get()
  @ApiOperation({ summary: "Liveness: the process is up (no dependency checks)" })
  live() {
    return this.health.liveness();
  }

  @Get("ready")
  @ApiOperation({ summary: "Readiness: database, Redis and S3 are reachable (503 otherwise)" })
  ready() {
    return this.health.readiness();
  }
}
