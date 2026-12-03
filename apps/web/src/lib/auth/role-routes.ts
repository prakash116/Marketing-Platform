import { UserRole } from "@aurevia/shared";

/** Where a signed-in user lands for their active role. Shared by `proxy.ts`'s
 *  redirect-to-your-own-area logic and the auth flow's post-login routing. */
export function roleHomePath(role: string | null | undefined): string {
  switch (role) {
    case UserRole.CREATOR:
      return "/creator";
    case UserRole.BUSINESS:
      return "/business";
    case UserRole.ADMIN:
      return "/admin";
    default:
      return "/login";
  }
}
