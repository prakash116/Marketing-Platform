import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { BusinessVerificationService } from "./business-verification.service";
import { BusinessProfileService } from "./business-profile.service";
import { BusinessController } from "./business.controller";
import { BusinessesController } from "./businesses.controller";
import { BusinessService } from "./business.service";

@Module({
  imports: [MediaModule],
  controllers: [BusinessController, BusinessesController],
  providers: [BusinessService, BusinessProfileService, BusinessVerificationService],
  exports: [BusinessService, BusinessProfileService, BusinessVerificationService],
})
export class BusinessModule {}
