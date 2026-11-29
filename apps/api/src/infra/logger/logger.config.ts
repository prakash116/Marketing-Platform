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
/**
 * pino-pretty is a devDependency, so it is absent from the production image
 * (built with `pnpm deploy --prod`). Asking pino for a transport that cannot be
 * resolved is a hard boot crash — "unable to determine transport target for
 * pino-pretty" — which means the image could not run with NODE_ENV=development
 * at all. Pretty output is a developer convenience and must never be the
 * difference between booting and not, so it is used only when actually present.
 */
function prettyTransportAvailable(): boolean {
  try {
    require.resolve("pino-pretty");
    return true;
  } catch {
    return false;
  }
}

export function buildLoggerParams(config: ConfigService): Params {
  const pretty = config.get("NODE_ENV") === "development" && prettyTransportAvailable();
  return {
    pinoHttp: {
      level: config.get("LOG_LEVEL"),
      genReqId: generateRequestId,
      // Every line logged during a request carries `requestId` (bound via AsyncLocalStorage).
      customAttributeKeys: { reqId: "requestId" },
      quietReqLogger: true,
      autoLogging: { ignore: (req) => QUIET_PATHS.test(req.url ?? "") },
      /*
       * Nothing on this list may ever reach a log sink. `*.x` matches a key at any
       * depth, so a nested `{ user: { upiId } }` is covered as well. Request bodies
       * are not serialised at all (see the req serializer below), so this is a
       * second line of defence for anything logged explicitly.
       */
      redact: {
        paths: [
          "req.headers.authorization",
          "req.headers.cookie",
          "req.headers['x-csrf-token']",
          'res.headers["set-cookie"]',
          "*.password",
          "*.otp",
          "*.code",
          "*.token",
          "*.accessToken",
          "*.refreshToken",
          "*.pan",
          "*.panEncrypted",
          "*.upiId",
          "*.dateOfBirth",
          "*.authorization",
          "*.cookie",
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
