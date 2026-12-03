import { io, type Socket } from "socket.io-client";

import { env } from "@/config/env";
import { getAccessToken } from "@/stores/auth-store";

/**
 * One Socket.IO connection for the whole tab, to the API's `/realtime`
 * namespace (same NestJS server as the REST API — see
 * `apps/api/src/infra/realtime/realtime.gateway.ts`). The auth token is a
 * callback, not a static value, so every (re)connect — including the
 * automatic reconnects socket.io does on its own — picks up whatever
 * `stores/auth-store.ts` holds at that moment instead of a stale one
 * captured when the socket was first created.
 */
let socket: Socket | undefined;

export function getRealtimeSocket(): Socket {
  socket ??= io(`${env.NEXT_PUBLIC_API_URL}/realtime`, {
    path: "/socket.io",
    autoConnect: false,
    auth: (cb) => {
      cb({ token: getAccessToken() });
    },
  });
  return socket;
}

/** Called once from `components/auth/session-boot.tsx` style lifecycle code
 *  on logout, so a stale socket from the previous account is never reused. */
export function disconnectRealtimeSocket(): void {
  socket?.disconnect();
  socket = undefined;
}
