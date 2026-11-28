import { pageQuerySchema } from "@aurevia/shared";
import { ValidationException } from "../exceptions/app.exception";
import { ZodValidationPipe } from "./zod-validation.pipe";

describe("ZodValidationPipe", () => {
  const pipe = new ZodValidationPipe(pageQuerySchema);

  it("returns parsed, coerced data", () => {
    expect(pipe.transform({ page: "2" })).toEqual({ page: 2, limit: 20 });
  });

  it("throws a 422 ValidationException with field details", () => {
    let error: unknown;
    try {
      pipe.transform({ page: "0", limit: "500" });
    } catch (e) {
      error = e;
    }
    expect(error).toBeInstanceOf(ValidationException);
    const ex = error as ValidationException;
    expect(ex.getStatus()).toBe(422);
    const body = ex.getResponse() as { details: { path: string }[] };
    expect(body.details.map((d) => d.path).sort()).toEqual(["limit", "page"]);
  });
});
