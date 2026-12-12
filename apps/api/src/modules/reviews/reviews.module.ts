import { Module } from "@nestjs/common";
import { MediaModule } from "../media/media.module";
import { MyReviewsController, ReviewsController } from "./reviews.controller";
import { ReviewsService } from "./reviews.service";

@Module({
  imports: [MediaModule],
  controllers: [ReviewsController, MyReviewsController],
  providers: [ReviewsService],
})
export class ReviewsModule {}
