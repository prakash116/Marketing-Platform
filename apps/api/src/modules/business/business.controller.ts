import { type UpdateBusinessInput, UserRole, updateBusinessSchema } from "@aurevia/shared";
import { Body, Controller, Get, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody } from "../../common/swagger/zod-openapi";
import { BusinessService } from "./business.service";

@ApiTags("Business")
@ApiBearerAuth()
@Roles(UserRole.BUSINESS)
@Controller("business")
export class BusinessController {
  constructor(private readonly business: BusinessService) {}

  @Get("me")
  @ApiOperation({ summary: "Own business profile" })
  me(@CurrentUser("id") userId: string) {
    return this.business.getMe(userId);
  }

  @Put("me")
  @ApiZodBody(updateBusinessSchema)
  @ApiOperation({ summary: "Create or update the business profile (onboarding + settings)" })
  update(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(updateBusinessSchema)) body: UpdateBusinessInput,
  ) {
    return this.business.updateMe(userId, body);
  }
}
