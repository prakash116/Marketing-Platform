import { type DemoRequestInput, demoRequestSchema } from "@aurevia/shared";
import { Body, Controller, HttpCode, Post } from "@nestjs/common";
import { ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Public } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody } from "../../common/swagger/zod-openapi";
import { LeadsService } from "./leads.service";

@ApiTags("Public")
@Public()
@Controller("public/demo-requests")
export class PublicLeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Post()
  @HttpCode(201)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiZodBody(demoRequestSchema)
  @ApiOperation({
    summary: "Book a demo (no login)",
    description:
      "Stores the request and emails the sales inbox. Returns only the id and time; the row is never readable publicly.",
  })
  create(@Body(new ZodValidationPipe(demoRequestSchema)) body: DemoRequestInput) {
    return this.leads.createDemoRequest(body);
  }
}
