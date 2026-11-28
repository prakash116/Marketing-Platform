import { type PipeTransform } from "@nestjs/common";
import { type z } from "zod";
import { ValidationException } from "../exceptions/app.exception";
import { zodIssues } from "../filters/error-mapper";

/**
 * Validate and transform input with a Zod schema (usually from `@aurevia/shared`).
 *
 * @example
 *   @Post()
 *   create(@Body(new ZodValidationPipe(createBriefSchema)) dto: CreateBrief) {}
 */
export class ZodValidationPipe<S extends z.ZodType> implements PipeTransform<unknown, z.output<S>> {
  constructor(private readonly schema: S) {}

  transform(value: unknown): z.output<S> {
    const result = this.schema.safeParse(value);
    if (!result.success) throw new ValidationException(zodIssues(result.error));
    return result.data;
  }
}
