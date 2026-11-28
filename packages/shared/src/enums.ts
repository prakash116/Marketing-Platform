export const UserRole = {
  CREATOR: "CREATOR",
  BUSINESS: "BUSINESS",
  ADMIN: "ADMIN",
} as const;
export type UserRole = (typeof UserRole)[keyof typeof UserRole];

export const UserStatus = {
  ACTIVE: "ACTIVE",
  SUSPENDED: "SUSPENDED",
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const MediaStatus = {
  UPLOADING: "UPLOADING",
  PENDING: "PENDING",
  READY: "READY",
  FAILED: "FAILED",
} as const;
export type MediaStatus = (typeof MediaStatus)[keyof typeof MediaStatus];
