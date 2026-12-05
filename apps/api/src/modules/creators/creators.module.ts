import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { ProfileViewsModule } from "../profile-views/profile-views.module";
import { AdminCreatorsController } from "./admin-creators.controller";
import { AdminCreatorsService } from "./admin-creators.service";
import { CreatorSerializer } from "./creator.serializer";
import { CreatorsController } from "./creators.controller";
import { CreatorsService } from "./creators.service";
import { PortfolioController } from "./portfolio.controller";
import { PortfolioService } from "./portfolio.service";
import { PublicCreatorsController } from "./public-creators.controller";
import { PublicCreatorsService } from "./public-creators.service";

@Module({
  imports: [MediaModule, ProfileViewsModule],
  controllers: [
    CreatorsController,
    PortfolioController,
    PublicCreatorsController,
    AdminCreatorsController,
  ],
  providers: [
    CreatorSerializer,
    CreatorsService,
    PortfolioService,
    PublicCreatorsService,
    AdminCreatorsService,
  ],
  exports: [CreatorsService],
})
export class CreatorsModule {}
