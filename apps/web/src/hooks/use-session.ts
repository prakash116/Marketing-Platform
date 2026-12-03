import { useAuthStore } from "@/stores/auth-store";

/**
 * The read side of `stores/auth-store.ts`, shaped for components: `hydrated`
 * is false only for the instant between mount and `bootstrapSession()`
 * settling (see `components/auth/session-boot.tsx`) — gate any
 * auth-dependent render on it so a signed-in user never flashes a logged-out
 * UI on reload.
 */
export function useSession() {
  const session = useAuthStore((state) => state.session);
  const hydrated = useAuthStore((state) => state.hydrated);

  return {
    hydrated,
    user: session?.user ?? null,
    accessToken: session?.accessToken ?? null,
    isAuthenticated: session !== null,
  };
}
