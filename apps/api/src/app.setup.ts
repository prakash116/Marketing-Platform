import "./common/utils/bigint-json";
import { API_VERSION_PREFIX } from "@aurevia/shared";
import { type NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import { Logger } from "nestjs-pino";
import { REQUEST_ID_HEADER } from "./common/utils/request-id";
import { ConfigService } from "./config/config.service";
import { RedisIoAdapter } from "./infra/realtime/redis-io.adapter";
import { basicAuth } from "./common/middleware/basic-auth";

/** Re-exported from @aurevia/shared so the web app and the API cannot disagree. */
export const API_PREFIX = API_VERSION_PREFIX;
export const BODY_LIMIT = "1mb";

/**
 * Everything that configures the HTTP app. Shared by `main.ts` and the e2e tests so tests
 * exercise exactly the production setup. Create the app with `{ bodyParser: false }`.
 */
export function configureApp(app: NestExpressApplication): NestExpressApplication {
  const config = app.get(ConfigService);

  app.useLogger(app.get(Logger));
  app.flushLogs();

  app.set("trust proxy", config.get("TRUST_PROXY"));
  app.setGlobalPrefix(API_PREFIX);
  app.useBodyParser("json", { limit: BODY_LIMIT });
  app.useBodyParser("urlencoded", { limit: BODY_LIMIT, extended: true });

  app.use(
    helmet({
      /*
       * The API only ever returns JSON, so a CSP protects nothing here (there is
       * no document for a browser to execute) while adding a header to every
       * response. The web app carries the CSP that matters; see
       * apps/web/src/config/security-headers.ts.
       */
      contentSecurityPolicy: false,
      // 1 year, subdomains included, so api.<domain> is pinned to HTTPS too.
      hsts: { maxAge: 31_536_000, includeSubDomains: true, preload: true },
      // Stops a browser from treating a JSON response as something else.
      noSniff: true,
      referrerPolicy: { policy: "no-referrer" },
      crossOriginResourcePolicy: { policy: "same-site" },
      // Deprecated and can introduce vulnerabilities; helmet disables it by default.
      xXssProtection: true,
    }),
  );
  app.enableCors({
    origin: config.get("CORS_ORIGINS"),
    credentials: true,
    exposedHeaders: [REQUEST_ID_HEADER],
  });

  const ioAdapter = new RedisIoAdapter(app);
  ioAdapter.connectToRedis();
  app.useWebSocketAdapter(ioAdapter);

  if (config.swaggerEnabled) {
    /*
     * Swagger lists every route, schema and error code. In development it is
     * open; anywhere else SWAGGER_PASSWORD is mandatory (enforced at boot by
     * env.schema.ts) and /docs sits behind basic auth.
     */
    const swaggerPassword = config.get("SWAGGER_PASSWORD");
    if (swaggerPassword) {
      app.use(["/docs", "/docs/json"], basicAuth(config.get("SWAGGER_USER"), swaggerPassword));
    }

    const document = SwaggerModule.createDocument(
      app,
      new DocumentBuilder()
        .setTitle("Aurevia API")
        .setDescription("Creator marketplace API. All responses use { success, data | error }.")
        .setVersion("1.0")
        .addBearerAuth()
        .build(),
    );
    SwaggerModule.setup("docs", app, document, { jsonDocumentUrl: "docs/json" });
  }

  app.enableShutdownHooks();
  return app;
}
