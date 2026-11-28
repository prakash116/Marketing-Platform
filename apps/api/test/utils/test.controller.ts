import { indianPhoneSchema } from "@aurevia/shared";
import { Body, Controller, Get, Post } from "@nestjs/common";
import { z } from "zod";
import { Public } from "../../src/common/decorators";
import { ZodValidationPipe } from "../../src/common/pipes/zod-validation.pipe";

export const testBodySchema = z.object({
  phone: indianPhoneSchema,
  email: z.email(),
  age: z.number().int().min(18),
});

/** Test-only routes, mounted by e2e specs via `createTestApp({ controllers: [...] })`. */
@Controller("__test")
export class TestController {
  @Public()
  @Post("validate")
  validate(@Body(new ZodValidationPipe(testBodySchema)) body: z.infer<typeof testBodySchema>) {
    return body;
  }

  @Public()
  @Get("throttle")
  throttle() {
    return { ok: true };
  }

  @Get("protected")
  protectedRoute() {
    return { secret: true };
  }
}
