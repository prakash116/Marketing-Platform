import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { AdminCreatorsController } from "./admin-creators.controller";
import { AdminCreatorsService } from "./admin-creators.service";
import { CreatorSerializer } from "./creator.serializer";
import { CreatorsController } from "./creators.controller";
import { CreatorsService } from "./creators.service";
import { PublicCreatorsController } from "./public-creators.controller";
import { PublicCreatorsService } from "./public-creators.service";

@Module({
  imports: [MediaModule],
  controllers: [CreatorsController, PublicCreatorsController, AdminCreatorsController],
  providers: [CreatorSerializer, CreatorsService, PublicCreatorsService, AdminCreatorsService],
  exports: [CreatorsService],
})
export class CreatorsModule {}
