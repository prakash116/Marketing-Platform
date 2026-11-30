import { Module } from "@nestjs/common";
import { ProfileViewsService } from "./profile-views.service";

@Module({
  providers: [ProfileViewsService],
  exports: [ProfileViewsService],
})
export class ProfileViewsModule {}
