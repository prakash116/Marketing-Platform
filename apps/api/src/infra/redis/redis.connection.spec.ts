import { buildRedisOptions } from "./redis.connection";

describe("buildRedisOptions", () => {
  it("parses password, port and db", () => {
    expect(buildRedisOptions("redis://:aurevia@localhost:6380/2")).toMatchObject({
      host: "localhost",
      port: 6380,
      password: "aurevia",
      db: 2,
    });
  });

  it("enables TLS for rediss:// and applies overrides", () => {
    const opts = buildRedisOptions("rediss://user:p%40ss@cache.example.com", {
      maxRetriesPerRequest: null,
    });
    expect(opts).toMatchObject({
      host: "cache.example.com",
      port: 6379,
      username: "user",
      password: "p@ss",
      db: 0,
      tls: {},
      maxRetriesPerRequest: null,
    });
  });
});
