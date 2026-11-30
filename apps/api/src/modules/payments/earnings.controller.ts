import {
  type EarningsLedgerQuery,
  type PayoutListQuery,
  UserRole,
  earningsLedgerQuerySchema,
  payoutListQuerySchema,
} from "@aurevia/shared";
import { Controller, Get, Param, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { EarningsService } from "./earnings.service";

@ApiTags("Earnings")
@ApiBearerAuth()
@Roles(UserRole.CREATOR)
@Controller()
export class EarningsController {
  constructor(private readonly earnings: EarningsService) {}

  @Get("creators/me/earnings/summary")
  @ApiOperation({ summary: "Lifetime net, pending (approved but not yet paid), paid this month" })
  summary(@CurrentUser("id") userId: string) {
    return this.earnings.summary(userId);
  }

  @Get("creators/me/earnings/ledger")
  @ApiZodQuery(earningsLedgerQuerySchema)
  @ApiOperation({ summary: "Per-contract earnings: gross, commission, TDS, net, status" })
  ledger(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(earningsLedgerQuerySchema)) query: EarningsLedgerQuery,
  ) {
    return this.earnings.ledger(userId, query);
  }

  @Get("creators/me/payouts")
  @ApiZodQuery(payoutListQuerySchema)
  @ApiOperation({ summary: "Payout history with UTR" })
  payouts(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(payoutListQuerySchema)) query: PayoutListQuery,
  ) {
    return this.earnings.payouts(userId, query);
  }

  @Get("payouts/:id/slip")
  @ApiOperation({ summary: "Structured payout slip data (frontend renders + prints it)" })
  slip(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.earnings.slip(userId, id);
  }
}
