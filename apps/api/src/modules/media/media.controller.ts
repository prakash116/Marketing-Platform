import { type PresignMediaInput, presignMediaSchema } from "@aurevia/shared";
import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post } from "@nestjs/common";
import { Throttle } from "@nestjs/throttler";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { z } from "zod";
import { CurrentUser } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody } from "../../common/swagger/zod-openapi";
import { MediaService } from "./media.service";

export const idParam = new ZodValidationPipe(z.cuid("must be a valid resource id"));

@ApiTags("Media")
@ApiBearerAuth()
@Controller("media")
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post("presign")
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Get a presigned PUT URL for an image upload",
    description:
      "jpeg/png/webp only; max 5 MB (VERIFICATION 3 MB). PUT the file to uploadUrl with exactly the returned headers, then call /media/:id/complete.",
  })
  @ApiZodBody(presignMediaSchema)
  presign(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(presignMediaSchema)) body: PresignMediaInput,
  ) {
    return this.media.presign(userId, body);
  }

  @Post(":id/complete")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: "Mark the upload done and start processing",
    description:
      "Checks the object exists, sets status PENDING and queues WebP processing. Poll GET /media/:id until READY.",
  })
  complete(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.media.complete(userId, id);
  }

  @Get(":id")
  @ApiOperation({ summary: "Media status and URLs (poll after complete)" })
  get(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.media.get(userId, id);
  }
}
