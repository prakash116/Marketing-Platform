import { ThrottlerStorageRedisService } from "@nest-lab/throttler-storage-redis";
import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { JwtModule } from "@nestjs/jwt";
import { ThrottlerModule, seconds } from "@nestjs/throttler";
import { SentryModule } from "@sentry/nestjs/setup";
import { LoggerModule } from "nestjs-pino";
import { HttpThrottlerGuard } from "./common/guards/http-throttler.guard";
import { AllExceptionsFilter } from "./common/filters/all-exceptions.filter";
import { JwtAuthGuard } from "./common/guards/jwt-auth.guard";
import { RolesGuard } from "./common/guards/roles.guard";
import { LoggingInterceptor } from "./common/interceptors/logging.interceptor";
import { ResponseInterceptor } from "./common/interceptors/response.interceptor";
import { TimeoutInterceptor } from "./common/interceptors/timeout.interceptor";
import { ConfigModule } from "./config/config.module";
import { ConfigService } from "./config/config.service";
import { buildLoggerParams } from "./infra/logger/logger.config";
import { CryptoModule } from "./infra/crypto/crypto.module";
import { MailModule } from "./infra/mail/mail.module";
import { PrismaModule } from "./infra/prisma/prisma.module";
import { QueueModule } from "./infra/queue/queue.module";
import { RealtimeModule } from "./infra/realtime/realtime.module";
import { RedisModule } from "./infra/redis/redis.module";
import { SettingsModule } from "./infra/settings/settings.module";
import { RedisService } from "./infra/redis/redis.service";
import { SchedulerModule } from "./infra/scheduler/scheduler.module";
import { StorageModule } from "./infra/storage/storage.module";
import { AuditModule } from "./modules/audit/audit.module";
import { AuthModule } from "./modules/auth/auth.module";
import { BusinessModule } from "./modules/business/business.module";
import { ChatModule } from "./modules/chat/chat.module";
import { CreatorsModule } from "./modules/creators/creators.module";
import { DashboardModule } from "./modules/dashboard/dashboard.module";
import { LandingModule } from "./modules/landing/landing.module";
import { LeadsModule } from "./modules/leads/leads.module";
import { HealthModule } from "./modules/health/health.module";
import { JobsModule } from "./modules/jobs/jobs.module";
import { OffersModule } from "./modules/offers/offers.module";
import { ReviewsModule } from "./modules/reviews/reviews.module";
import { ConnectionsModule } from "./modules/connections/connections.module";
import { MediaModule } from "./modules/media/media.module";
import { NotificationsModule } from "./modules/notifications/notifications.module";
import { PaymentsModule } from "./modules/payments/payments.module";
import { ProfileViewsModule } from "./modules/profile-views/profile-views.module";

@Module({
  imports: [
    SentryModule.forRoot(),
    ConfigModule,
    LoggerModule.forRootAsync({ inject: [ConfigService], useFactory: buildLoggerParams }),

    // ---- infrastructure ----
    PrismaModule,
    RedisModule,
    SettingsModule,
    ThrottlerModule.forRootAsync({
      inject: [ConfigService, RedisService],
      useFactory: (config: ConfigService, redis: RedisService) => ({
        throttlers: [
          { ttl: seconds(config.get("THROTTLE_TTL_SECONDS")), limit: config.get("THROTTLE_LIMIT") },
        ],
        storage: new ThrottlerStorageRedisService(redis.client),
        // CI/e2e: parallel browser runs share one IP (refused in production).
        skipIf: () => config.get("OTP_DISABLE_RATE_LIMITS"),
      }),
    }),
    JwtModule.registerAsync({
      global: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get("JWT_ACCESS_SECRET"),
        signOptions: { expiresIn: config.get("JWT_ACCESS_TTL") as `${number}m` },
      }),
    }),
    CryptoModule,
    QueueModule,
    StorageModule,
    MailModule,
    RealtimeModule,
    SchedulerModule,

    // ---- feature modules ----
    AuditModule,
    HealthModule,
    AuthModule,
    MediaModule,
    NotificationsModule,
    CreatorsModule,
    BusinessModule,
    JobsModule,
    OffersModule,
    ReviewsModule,
    ConnectionsModule,
    ChatModule,
    PaymentsModule,
    ProfileViewsModule,
    DashboardModule,
    LandingModule,
    LeadsModule,
  ],
  providers: [
    // Guards run in this order: rate limit → authenticate → authorise.
    { provide: APP_GUARD, useClass: HttpThrottlerGuard },
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: LoggingInterceptor },
    { provide: APP_INTERCEPTOR, useClass: TimeoutInterceptor },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class AppModule {}
