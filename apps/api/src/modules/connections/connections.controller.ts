import {
  type ConnectionListQuery,
  connectionListQuerySchema,
  type RequestConnectionInput,
  requestConnectionSchema,
} from "@aurevia/shared";
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody, ApiZodQuery } from "../../common/swagger/zod-openapi";
import { idParam } from "../media/media.controller";
import { ConnectionsService } from "./connections.service";

@ApiTags("Connections")
@ApiBearerAuth()
@Controller("connections")
export class ConnectionsController {
  constructor(private readonly connections: ConnectionsService) {}

  @Get("counts")
  @ApiOperation({ summary: "How many connections, incoming and outgoing requests I have" })
  counts(@CurrentUser("id") userId: string) {
    return this.connections.counts(userId);
  }

  @Get()
  @ApiZodQuery(connectionListQuerySchema)
  @ApiOperation({ summary: "My connections, or pending requests (incoming/outgoing)" })
  list(
    @CurrentUser("id") userId: string,
    @Query(new ZodValidationPipe(connectionListQuerySchema)) query: ConnectionListQuery,
  ) {
    return this.connections.list(userId, query);
  }

  @Post()
  @ApiZodBody(requestConnectionSchema)
  @ApiOperation({ summary: "Send a connection request to a creator or business" })
  request(
    @CurrentUser("id") userId: string,
    @Body(new ZodValidationPipe(requestConnectionSchema)) body: RequestConnectionInput,
  ) {
    return this.connections.request(userId, body);
  }

  @Post(":id/accept")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Accept a request I received" })
  accept(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.connections.accept(userId, id);
  }

  @Post(":id/decline")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Decline a request I received" })
  decline(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    return this.connections.decline(userId, id);
  }

  @Delete(":id")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Remove a connection or withdraw my pending request" })
  async remove(@CurrentUser("id") userId: string, @Param("id", idParam) id: string) {
    await this.connections.remove(userId, id);
    return { success: true };
  }
}
