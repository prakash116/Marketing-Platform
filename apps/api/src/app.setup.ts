import "./common/utils/bigint-json";
import { type NestExpressApplication } from "@nestjs/platform-express";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import helmet from "helmet";
import { Logger } from "nestjs-pino";
import { REQUEST_ID_HEADER } from "./common/utils/request-id";
import { ConfigService } from "./config/config.service";
import { RedisIoAdapter } from "./infra/realtime/redis-io.adapter";

export const API_PREFIX = "api/v1";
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

  app.use(helmet());
  app.enableCors({
    origin: config.get("CORS_ORIGINS"),
    credentials: true,
    exposedHeaders: [REQUEST_ID_HEADER],
  });

  const ioAdapter = new RedisIoAdapter(app);
  ioAdapter.connectToRedis();
  app.useWebSocketAdapter(ioAdapter);

  if (config.swaggerEnabled) {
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
