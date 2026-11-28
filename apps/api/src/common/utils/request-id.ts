import { randomUUID } from "node:crypto";
import { type IncomingMessage, type ServerResponse } from "node:http";

export const REQUEST_ID_HEADER = "x-request-id";
const SAFE_ID = /^[A-Za-z0-9._:-]{1,128}$/;

/** Reuse a sane incoming `x-request-id` (e.g. from nginx) or mint a new one. */
export function generateRequestId(req: IncomingMessage, res: ServerResponse): string {
  const incoming = req.headers[REQUEST_ID_HEADER];
  const id = typeof incoming === "string" && SAFE_ID.test(incoming) ? incoming : randomUUID();
  res.setHeader(REQUEST_ID_HEADER, id);
  return id;
}

/** The id pino-http assigned to this request, or a fresh one if logging middleware did not run. */
export function resolveRequestId(
  req: IncomingMessage & { id?: unknown },
  res: ServerResponse,
): string {
  if (typeof req.id === "string" || typeof req.id === "number") return String(req.id);
  const id = generateRequestId(req, res);
  req.id = id;
  return id;
}
