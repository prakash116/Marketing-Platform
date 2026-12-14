import { UserRole } from "@aurevia/shared";
import { Controller, Get } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { BusinessDashboardService } from "./business-dashboard.service";

@ApiTags("Businesses")
@ApiBearerAuth()
@Roles(UserRole.BUSINESS)
@Controller("businesses/me")
export class BusinessDashboardController {
  constructor(private readonly dashboard: BusinessDashboardService) {}

  @Get("dashboard")
  @ApiOperation({
    summary: "Business dashboard summary",
    description:
      "Stats (open jobs/active contracts/creators hired/spend/pending), 12-month spend, pending actions, recent messages and notifications, recommended creators - one call, cached 60 s.",
  })
  get(@CurrentUser("id") userId: string) {
    return this.dashboard.get(userId);
  }
}
