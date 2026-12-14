import { Module } from "@nestjs/common";
import { ConfigService } from "../../config/config.service";
import { AccountController } from "./account.controller";
import { AccountService } from "./account.service";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { Msg91OtpProvider } from "./otp/msg91-otp.provider";
import { OTP_PROVIDER } from "./otp/otp-provider";
import { OtpStore } from "./otp/otp-store";
import { OtpService } from "./otp/otp.service";
import { StaticOtpProvider } from "./otp/static-otp.provider";
import { RoleProfilesService } from "./role-profiles.service";
import { TokenService } from "./token.service";

@Module({
  controllers: [AuthController, AccountController],
  providers: [
    OtpStore,
    StaticOtpProvider,
    Msg91OtpProvider,
    {
      provide: OTP_PROVIDER,
      inject: [ConfigService, StaticOtpProvider, Msg91OtpProvider],
      useFactory: (
        config: ConfigService,
        staticProvider: StaticOtpProvider,
        msg91: Msg91OtpProvider,
      ) => (config.get("OTP_PROVIDER") === "msg91" ? msg91 : staticProvider),
    },
    OtpService,
    TokenService,
    RoleProfilesService,
    AuthService,
    AccountService,
  ],
  exports: [TokenService, RoleProfilesService],
})
export class AuthModule {}
