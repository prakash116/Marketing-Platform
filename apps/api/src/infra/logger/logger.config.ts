import { type Params } from "nestjs-pino";
import { type ConfigService } from "../../config/config.service";
import { generateRequestId } from "../../common/utils/request-id";

const AUTH_PATH = /^\/api\/v\d+\/auth(\/|$)/;
const QUIET_PATHS = /^\/api\/v\d+\/health(\/|$)/;

/**
 * pino-http config: JSON logs in production, pretty logs in development, `requestId` on every
 * line and in the `x-request-id` response header. Request bodies are never serialised; for auth
 * routes the query string is dropped too (OTP codes, tokens).
 */
export function buildLoggerParams(config: ConfigService): Params {
  const pretty = config.get("NODE_ENV") === "development";
  return {
    pinoHttp: {
      level: config.get("LOG_LEVEL"),
      genReqId: generateRequestId,
      // Every line logged during a request carries `requestId` (bound via AsyncLocalStorage).
      customAttributeKeys: { reqId: "requestId" },
      quietReqLogger: true,
      autoLogging: { ignore: (req) => QUIET_PATHS.test(req.url ?? "") },
      redact: {
        paths: [
          "req.headers.authorization",
          "req.headers.cookie",
          'res.headers["set-cookie"]',
          "*.password",
          "*.otp",
          "*.token",
        ],
        censor: "[redacted]",
      },
      serializers: {
        req: (req: { method: string; url: string; remoteAddress?: string }) => ({
          method: req.method,
          url: AUTH_PATH.test(req.url) ? req.url.split("?")[0] : req.url,
          remoteAddress: req.remoteAddress,
        }),
        res: (res: { statusCode: number }) => ({ statusCode: res.statusCode }),
      },
      transport: pretty
        ? { target: "pino-pretty", options: { singleLine: true, translateTime: "SYS:HH:MM:ss.l" } }
        : undefined,
    },
  };
}
