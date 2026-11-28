import "./instrument";
import { EnvValidationError } from "@aurevia/shared";
import { NestFactory } from "@nestjs/core";
import { type NestExpressApplication } from "@nestjs/platform-express";
import { Logger } from "nestjs-pino";
import { AppModule } from "./app.module";
import { API_PREFIX, configureApp } from "./app.setup";
import { ConfigService } from "./config/config.service";

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    bodyParser: false,
    abortOnError: false,
  });
  configureApp(app);

  const config = app.get(ConfigService);
  await app.listen(config.get("PORT"), "0.0.0.0");

  const logger = app.get(Logger);
  logger.log(`API ready on ${config.get("API_URL")}/${API_PREFIX}`, "Bootstrap");
  if (config.swaggerEnabled) logger.log(`Swagger on ${config.get("API_URL")}/docs`, "Bootstrap");
}

bootstrap().catch((err: unknown) => {
  // The logger may not exist yet (e.g. invalid env), so print directly and exit non-zero.
  // eslint-disable-next-line no-console
  console.error(err instanceof EnvValidationError ? err.message : err);
  process.exit(1);
});
