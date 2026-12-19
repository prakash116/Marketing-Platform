import { type INestApplicationContext } from "@nestjs/common";
import { IoAdapter } from "@nestjs/platform-socket.io";
import { createAdapter } from "@socket.io/redis-adapter";
import { type Server, type ServerOptions } from "socket.io";
import { ConfigService } from "../../config/config.service";
import { RedisService } from "../redis/redis.service";

/**
 * Socket.IO adapter backed by Redis pub/sub so events reach clients connected to any API instance.
 * The pub/sub connections are tracked by RedisService and closed on shutdown.
 */
export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor?: ReturnType<typeof createAdapter>;
  private readonly corsOrigins: string[];

  constructor(private readonly app: INestApplicationContext) {
    super(app);
    this.corsOrigins = app.get(ConfigService).get("CORS_ORIGINS");
  }

  connectToRedis(): void {
    const redis = this.app.get(RedisService);
    const pub = redis.createClient("socket-pub");
    const sub = redis.createClient("socket-sub");
    this.adapterConstructor = createAdapter(pub, sub);
  }

  override createIOServer(port: number, options?: ServerOptions): Server {
    // Nest passes a partial options object at runtime even though the type is the full one.
    const merged = {
      ...options,
      cors: { origin: this.corsOrigins, credentials: true },
    } as ServerOptions;
    const server = super.createIOServer(port, merged);
    if (this.adapterConstructor) server.adapter(this.adapterConstructor);
    return server;
  }
}
