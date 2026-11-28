import { createParamDecorator, type ExecutionContext } from "@nestjs/common";
import { type Request } from "express";

export interface RequestMeta {
  ip: string | null;
  userAgent: string | null;
}

export function requestMeta(req: Request): RequestMeta {
  const ua = req.headers["user-agent"];
  return {
    ip: req.ip ?? null,
    userAgent: typeof ua === "string" ? ua.slice(0, 255) : null,
  };
}

/** `@Meta() meta: RequestMeta` → client ip + user agent (for sessions and audit logs). */
export const Meta = createParamDecorator((_: unknown, ctx: ExecutionContext) =>
  requestMeta(ctx.switchToHttp().getRequest<Request>()),
);
