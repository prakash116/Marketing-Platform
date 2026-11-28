import { Inject, Injectable } from "@nestjs/common";
import { type Env } from "./env.schema";

export const ENV = Symbol("ENV");

/** Typed, validated access to environment variables. */
@Injectable()
export class ConfigService {
  constructor(@Inject(ENV) private readonly env: Env) {}

  get<K extends keyof Env>(key: K): Env[K] {
    return this.env[key];
  }

  get isProduction(): boolean {
    return this.env.NODE_ENV === "production";
  }

  get isTest(): boolean {
    return this.env.NODE_ENV === "test";
  }

  get swaggerEnabled(): boolean {
    return this.env.SWAGGER_ENABLED ?? !this.isProduction;
  }

  get mailTransport(): "smtp" | "ses" {
    return this.env.MAIL_TRANSPORT ?? (this.isProduction ? "ses" : "smtp");
  }
}
