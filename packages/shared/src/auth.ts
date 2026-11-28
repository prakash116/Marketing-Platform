import { z } from "zod";
import { UserRole, type UserStatus } from "./enums";
import { indianPhoneSchema } from "./schemas";

export const OTP_LENGTH = 6;
export const OTP_TTL_SECONDS = 5 * 60;
export const OTP_RESEND_SECONDS = 30;

export const otpCodeSchema = z
  .string()
  .trim()
  .regex(new RegExp(`^\\d{${OTP_LENGTH}}$`), `must be a ${OTP_LENGTH}-digit code`);

export const sendOtpSchema = z.object({ phone: indianPhoneSchema });
export type SendOtpInput = z.infer<typeof sendOtpSchema>;

export const verifyOtpSchema = z.object({ phone: indianPhoneSchema, code: otpCodeSchema });
export type VerifyOtpInput = z.infer<typeof verifyOtpSchema>;

export const refreshTokenSchema = z.object({ refreshToken: z.string().min(32).max(200) });
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;

/** Roles a user can give themselves. ADMIN is only ever assigned by seed/ops. */
export const SELF_ASSIGNABLE_ROLES = [UserRole.CREATOR, UserRole.BUSINESS] as const;

const anyRole = z.enum([UserRole.CREATOR, UserRole.BUSINESS, UserRole.ADMIN]);

/** Accepts any role so that asking for ADMIN is a clear 403, not a validation error. */
export const addRoleSchema = z.object({ role: anyRole });
export type AddRoleInput = z.infer<typeof addRoleSchema>;

export const activeRoleSchema = z.object({ role: anyRole });
export type ActiveRoleInput = z.infer<typeof activeRoleSchema>;

// ---------- responses ----------

export interface SendOtpResponse {
  /** Seconds until the user may request another code. */
  resendInSeconds: number;
  expiresInSeconds: number;
}

export interface MeProfiles {
  creator: {
    id: string;
    username: string | null;
    onboardingStep: number;
    status: string;
  } | null;
  business: { id: string } | null;
}

export interface MeResponse {
  id: string;
  phone: string;
  email: string | null;
  name: string | null;
  status: UserStatus;
  roles: UserRole[];
  activeRole: UserRole | null;
  profiles: MeProfiles;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  /** Seconds until the access token expires. */
  accessTokenExpiresIn: number;
  refreshToken: string;
  refreshTokenExpiresAt: string;
}

export interface VerifyOtpResponse extends AuthTokens {
  user: MeResponse;
  isNewUser: boolean;
}

/** Returned by role changes: a fresh access token carrying the new roles/activeRole. */
export interface RoleChangeResponse {
  accessToken: string;
  accessTokenExpiresIn: number;
  user: MeResponse;
}

/** Claims inside the access token. */
export interface AccessTokenClaims {
  sub: string;
  roles: UserRole[];
  activeRole: UserRole | null;
  /** Refresh-token (session) id, used by logout. */
  sid: string;
}
