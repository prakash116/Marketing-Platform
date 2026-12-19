import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { LandingService } from "./landing.service";
import { PublicLandingController } from "./public-landing.controller";

/** Public, cached, read-only rows for the marketing landing page. */
@Module({
  imports: [MediaModule],
  controllers: [PublicLandingController],
  providers: [LandingService],
})
export class LandingModule {}
