import {
  type ExperienceInput,
  type ReorderInput,
  type TrainingInput,
  UserRole,
  experienceSchema,
  reorderSchema,
  trainingSchema,
} from "@aurevia/shared";
import { Body, Controller, Delete, Get, Param, Post, Put } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { CurrentUser, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { ApiZodBody } from "../../common/swagger/zod-openapi";
import { PortfolioService } from "./portfolio.service";

const pipe = <S extends Parameters<typeof ApiZodBody>[0]>(schema: S) =>
  new ZodValidationPipe(schema);

/** Portfolio sections the creator manages: experience (T6), training (T7), work items (T8). */
@ApiTags("Creators")
@ApiBearerAuth()
@Roles(UserRole.CREATOR)
@Controller("creators/me")
export class PortfolioController {
  constructor(private readonly portfolio: PortfolioService) {}

  // ------------------------------------------------------------------ experience

  @Get("experience")
  @ApiOperation({ summary: "Experience timeline, in display order" })
  listExperience(@CurrentUser("id") userId: string) {
    return this.portfolio.listExperience(userId);
  }

  @Post("experience")
  @ApiOperation({ summary: "Add an experience (max 20); returns the full list" })
  @ApiZodBody(experienceSchema)
  addExperience(
    @CurrentUser("id") userId: string,
    @Body(pipe(experienceSchema)) body: ExperienceInput,
  ) {
    return this.portfolio.addExperience(userId, body);
  }

  @Put("experience/order")
  @ApiOperation({ summary: "Reorder experiences ({ ids } in the new order, all of them)" })
  @ApiZodBody(reorderSchema)
  reorderExperience(
    @CurrentUser("id") userId: string,
    @Body(pipe(reorderSchema)) body: ReorderInput,
  ) {
    return this.portfolio.reorderExperience(userId, body);
  }

  @Put("experience/:id")
  @ApiOperation({ summary: "Replace an experience" })
  @ApiZodBody(experienceSchema)
  updateExperience(
    @CurrentUser("id") userId: string,
    @Param("id") id: string,
    @Body(pipe(experienceSchema)) body: ExperienceInput,
  ) {
    return this.portfolio.updateExperience(userId, id, body);
  }

  @Delete("experience/:id")
  @ApiOperation({ summary: "Remove an experience" })
  deleteExperience(@CurrentUser("id") userId: string, @Param("id") id: string) {
    return this.portfolio.deleteExperience(userId, id);
  }

  // ------------------------------------------------------------------ training

  @Get("training")
  @ApiOperation({ summary: "Training & certifications, in display order" })
  listTraining(@CurrentUser("id") userId: string) {
    return this.portfolio.listTraining(userId);
  }

  @Post("training")
  @ApiOperation({ summary: "Add a training/certificate (max 20); returns the full list" })
  @ApiZodBody(trainingSchema)
  addTraining(@CurrentUser("id") userId: string, @Body(pipe(trainingSchema)) body: TrainingInput) {
    return this.portfolio.addTraining(userId, body);
  }

  @Put("training/order")
  @ApiOperation({ summary: "Reorder trainings ({ ids } in the new order, all of them)" })
  @ApiZodBody(reorderSchema)
  reorderTraining(
    @CurrentUser("id") userId: string,
    @Body(pipe(reorderSchema)) body: ReorderInput,
  ) {
    return this.portfolio.reorderTraining(userId, body);
  }

  @Put("training/:id")
  @ApiOperation({ summary: "Replace a training/certificate" })
  @ApiZodBody(trainingSchema)
  updateTraining(
    @CurrentUser("id") userId: string,
    @Param("id") id: string,
    @Body(pipe(trainingSchema)) body: TrainingInput,
  ) {
    return this.portfolio.updateTraining(userId, id, body);
  }

  @Delete("training/:id")
  @ApiOperation({ summary: "Remove a training/certificate" })
  deleteTraining(@CurrentUser("id") userId: string, @Param("id") id: string) {
    return this.portfolio.deleteTraining(userId, id);
  }
}
