import { type RedisOptions } from "ioredis";

/**
 * The single place that turns `REDIS_URL` into ioredis options. Used by the cache client,
 * the throttler, BullMQ and the Socket.IO adapter so they all connect the same way.
 */
export function buildRedisOptions(url: string, overrides: RedisOptions = {}): RedisOptions {
  const parsed = new URL(url);
  const db = parsed.pathname.length > 1 ? Number(parsed.pathname.slice(1)) : 0;
  return {
    host: parsed.hostname,
    port: parsed.port ? Number(parsed.port) : 6379,
    username: parsed.username ? decodeURIComponent(parsed.username) : undefined,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    db: Number.isInteger(db) ? db : 0,
    ...(parsed.protocol === "rediss:" && { tls: {} }),
    // Exponential-ish reconnect backoff capped at 5s.
    retryStrategy: (times) => Math.min(times * 200, 5_000),
    ...overrides,
  };
}
