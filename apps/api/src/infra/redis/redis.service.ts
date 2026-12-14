import { Injectable, Logger, type OnApplicationShutdown } from "@nestjs/common";
import { Redis, type RedisOptions } from "ioredis";
import { ConfigService } from "../../config/config.service";
import { buildRedisOptions } from "./redis.connection";

const CACHE_PREFIX = "cache:";

@Injectable()
export class RedisService implements OnApplicationShutdown {
  private readonly logger = new Logger(RedisService.name);
  private readonly clients = new Set<Redis>();

  /** Shared connection for cache + throttler. */
  readonly client: Redis;

  constructor(private readonly config: ConfigService) {
    this.client = this.createClient("main");
  }

  /** Create an extra tracked connection (e.g. pub/sub). All tracked clients close on shutdown. */
  createClient(name: string, overrides: RedisOptions = {}): Redis {
    const client = new Redis(
      buildRedisOptions(this.config.get("REDIS_URL"), {
        connectionName: `aurevia:${name}`,
        ...overrides,
      }),
    );
    client.on("error", (err: Error) => this.logger.warn(`Redis[${name}] ${err.message}`));
    this.clients.add(client);
    return client;
  }

  async ping(): Promise<string> {
    return this.client.ping();
  }

  // ---------- cache helpers (JSON values) ----------

  async cacheGet<T>(key: string): Promise<T | null> {
    const raw = await this.client.get(CACHE_PREFIX + key);
    return raw === null ? null : (JSON.parse(raw) as T);
  }

  async cacheSet(key: string, value: unknown, ttlSeconds: number): Promise<void> {
    await this.client.set(CACHE_PREFIX + key, JSON.stringify(value), "EX", ttlSeconds);
  }

  async cacheDel(...keys: string[]): Promise<number> {
    if (keys.length === 0) return 0;
    return this.client.del(...keys.map((k) => CACHE_PREFIX + k));
  }

  /** Current value of a cache-generation counter (0 when never bumped). */
  async cacheVersion(key: string): Promise<number> {
    const raw = await this.client.get(CACHE_PREFIX + key);
    return raw === null ? 0 : Number(raw);
  }

  /** Bump a cache-generation counter; keys built from the old value stop being read. */
  async bumpCacheVersion(key: string): Promise<number> {
    return this.client.incr(CACHE_PREFIX + key);
  }

  /** Read-through cache: return cached value or compute, store and return it. */
  async cacheWrap<T>(key: string, ttlSeconds: number, compute: () => Promise<T>): Promise<T> {
    const cached = await this.cacheGet<T>(key);
    if (cached !== null) return cached;
    const value = await compute();
    await this.cacheSet(key, value, ttlSeconds);
    return value;
  }

  async onApplicationShutdown(): Promise<void> {
    await Promise.all(
      [...this.clients].map(async (client) => {
        try {
          await client.quit();
        } catch {
          client.disconnect();
        }
      }),
    );
    this.clients.clear();
    this.logger.log("Redis connections closed");
  }
}
