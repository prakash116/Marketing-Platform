import { Global, Module } from "@nestjs/common";
import { ConfigService, ENV } from "./config.service";
import { validateEnv } from "./env.schema";

/**
 * Validates `process.env` when the module is instantiated, so the app refuses to boot
 * with a missing or invalid variable.
 */
@Global()
@Module({
  providers: [{ provide: ENV, useFactory: () => validateEnv(process.env) }, ConfigService],
  exports: [ConfigService],
})
export class ConfigModule {}
