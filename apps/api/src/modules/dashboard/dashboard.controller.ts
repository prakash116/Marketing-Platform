import { UserRole } from "@aurevia/shared";
import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { DashboardService } from "./dashboard.service";

@ApiTags("Creators")
@ApiBearerAuth()
@Roles(UserRole.CREATOR)
@Controller("creators/me")
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get("dashboard")
  @ApiOperation({
    summary: "Dashboard summary",
    description:
      "Completion, verification, stats (profile views/applications/active jobs/earnings), jobs for you, pending actions, recent messages and notifications - one call.",
  })
  get(@CurrentUser("id") userId: string) {
    return this.dashboard.get(userId);
  }
}
