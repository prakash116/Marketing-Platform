import { applyDecorators } from "@nestjs/common";
import { ApiBody, type ApiBodyOptions, ApiQuery } from "@nestjs/swagger";
import { z } from "zod";

// The SchemaObject type isn't exported from the package root; derive it from ApiBody's options.
type SchemaObject = Extract<
  Extract<ApiBodyOptions, { schema: unknown }>["schema"],
  { type?: unknown }
> & {
  properties?: Record<string, unknown>;
  required?: string[];
};

/** Convert a Zod schema (from @aurevia/shared) into an OpenAPI 3.0 schema object. */
export function zodToOpenApi(schema: z.ZodType): SchemaObject {
  const json = z.toJSONSchema(schema, {
    io: "input",
    target: "openapi-3.0",
    unrepresentable: "any",
  });
  const { $schema: _ignored, ...rest } = json as Record<string, unknown>;
  return rest;
}

/** Document a request body with the same Zod schema the ZodValidationPipe enforces. */
export function ApiZodBody(schema: z.ZodType, description?: string) {
  return ApiBody({ schema: zodToOpenApi(schema), description });
}

/** Document each property of a Zod object schema as a query parameter. */
export function ApiZodQuery(schema: z.ZodObject) {
  const json = zodToOpenApi(schema);
  const properties = (json.properties ?? {}) as Record<string, SchemaObject>;
  const required = new Set(json.required ?? []);
  return applyDecorators(
    ...Object.entries(properties).map(([name, prop]) =>
      ApiQuery({ name, required: required.has(name), schema: prop }),
    ),
  );
}
