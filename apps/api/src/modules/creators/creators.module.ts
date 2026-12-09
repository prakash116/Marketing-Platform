import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { ProfileViewsModule } from "../profile-views/profile-views.module";
import { AdminCreatorsController } from "./admin-creators.controller";
import { AdminCreatorsService } from "./admin-creators.service";
import { CreatorSearchController } from "./creator-search.controller";
import { CreatorSearchService } from "./creator-search.service";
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
    CreatorSearchController,
    PortfolioController,
    PublicCreatorsController,
    AdminCreatorsController,
  ],
  providers: [
    CreatorSerializer,
    CreatorsService,
    CreatorSearchService,
    PortfolioService,
    PublicCreatorsService,
    AdminCreatorsService,
  ],
  exports: [CreatorsService, CreatorSearchService],
})
export class CreatorsModule {}
