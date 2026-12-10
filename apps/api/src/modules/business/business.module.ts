import { Module } from "@nestjs/common";
import { CreatorsModule } from "../creators/creators.module";
import { MediaModule } from "../media/media.module";
import { NotificationsModule } from "../notifications/notifications.module";
import { ShortlistsController } from "./shortlists.controller";
import { ShortlistsService } from "./shortlists.service";
import { BusinessVerificationService } from "./business-verification.service";
import { BusinessProfileService } from "./business-profile.service";
import { BusinessController } from "./business.controller";
import { BusinessesController } from "./businesses.controller";
import { BusinessService } from "./business.service";
import { PublicBusinessController } from "./public-business.controller";
import { PublicBusinessService } from "./public-business.service";

@Module({
  imports: [MediaModule, CreatorsModule, NotificationsModule],
  controllers: [
    BusinessController,
    BusinessesController,
    ShortlistsController,
    PublicBusinessController,
  ],
  providers: [
    BusinessService,
    PublicBusinessService,
    BusinessProfileService,
    BusinessVerificationService,
    ShortlistsService,
  ],
  exports: [
    BusinessService,
    BusinessProfileService,
    BusinessVerificationService,
    PublicBusinessService,
  ],
})
export class BusinessModule {}
