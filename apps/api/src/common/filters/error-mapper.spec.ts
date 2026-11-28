import { NotFoundException, HttpStatus } from "@nestjs/common";
import { ThrottlerException } from "@nestjs/throttler";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { AppException } from "../exceptions/app.exception";
import { mapError } from "./error-mapper";

function prismaError(code: string, meta?: Record<string, unknown>) {
  return new Prisma.PrismaClientKnownRequestError("boom", { code, clientVersion: "6", meta });
}

describe("mapError", () => {
  it("maps Zod errors to 422 with field details", () => {
    const result = z.object({ email: z.email() }).safeParse({ email: "nope" });
    const mapped = mapError(result.error);
    expect(mapped.status).toBe(422);
    expect(mapped.code).toBe("VALIDATION_ERROR");
    expect(mapped.details).toEqual([
      expect.objectContaining({ path: "email", code: "invalid_format" }),
    ]);
  });

  it("maps Prisma unique violation to 409 and not-found to 404", () => {
    expect(mapError(prismaError("P2002", { target: ["phone"] }))).toMatchObject({
      status: 409,
      code: "CONFLICT",
      details: { fields: ["phone"] },
    });
    expect(mapError(prismaError("P2025"))).toMatchObject({ status: 404, code: "NOT_FOUND" });
  });

  it("keeps AppException code and details", () => {
    const mapped = mapError(
      new AppException(HttpStatus.CONFLICT, "PHONE_TAKEN", "Taken", { a: 1 }),
    );
    expect(mapped).toEqual({
      status: 409,
      code: "PHONE_TAKEN",
      message: "Taken",
      details: { a: 1 },
    });
  });

  it("maps Nest HTTP exceptions by status", () => {
    expect(mapError(new NotFoundException("Cannot GET /x"))).toMatchObject({
      status: 404,
      code: "NOT_FOUND",
      message: "Cannot GET /x",
    });
    expect(mapError(new ThrottlerException())).toMatchObject({
      status: 429,
      code: "TOO_MANY_REQUESTS",
    });
  });

  it("maps body-parser errors and hides unknown errors", () => {
    const tooLarge = Object.assign(new Error("request entity too large"), { status: 413 });
    expect(mapError(tooLarge)).toMatchObject({ status: 413, code: "PAYLOAD_TOO_LARGE" });
    expect(mapError(new Error("db password leaked"))).toEqual({
      status: 500,
      code: "INTERNAL_ERROR",
      message: "Internal server error",
    });
  });
});
