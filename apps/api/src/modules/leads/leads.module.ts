import { Module } from "@nestjs/common";
import { LeadsService } from "./leads.service";
import { PublicLeadsController } from "./public-leads.controller";

/** Public "Book a demo" requests. */
@Module({
  controllers: [PublicLeadsController],
  providers: [LeadsService],
})
export class LeadsModule {}
