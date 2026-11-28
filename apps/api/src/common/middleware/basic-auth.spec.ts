import type { NextFunction, Request, Response } from "express";
import { basicAuth } from "./basic-auth";

function run(authorization?: string) {
  const middleware = basicAuth("docs-user", "a-long-enough-password");
  const req = { headers: authorization ? { authorization } : {} } as Request;

  const res = {
    statusCode: 0,
    headers: {} as Record<string, string>,
    body: undefined as unknown,
    setHeader(name: string, value: string) {
      this.headers[name] = value;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(payload: unknown) {
      this.body = payload;
      return this;
    },
  };

  let nextCalled = false;
  const next: NextFunction = () => {
    nextCalled = true;
  };

  middleware(req, res as unknown as Response, next);
  return { nextCalled, res };
}

const encode = (value: string) => Buffer.from(value, "utf8").toString("base64");

describe("basicAuth", () => {
  it("lets the right credentials through", () => {
    const { nextCalled } = run(`Basic ${encode("docs-user:a-long-enough-password")}`);
    expect(nextCalled).toBe(true);
  });

  it("accepts the scheme case-insensitively", () => {
    expect(run(`basic ${encode("docs-user:a-long-enough-password")}`).nextCalled).toBe(true);
  });

  it("keeps a password that contains a colon intact", () => {
    const middleware = basicAuth("u", "pa:ss:word");
    const req = { headers: { authorization: `Basic ${encode("u:pa:ss:word")}` } } as Request;
    let ok = false;
    middleware(
      req,
      { setHeader() {}, status: () => ({ json() {} }) } as unknown as Response,
      () => {
        ok = true;
      },
    );
    expect(ok).toBe(true);
  });

  it.each([
    ["no header", undefined],
    ["wrong password", `Basic ${encode("docs-user:wrong")}`],
    ["wrong user", `Basic ${encode("other:a-long-enough-password")}`],
    ["empty password", `Basic ${encode("docs-user:")}`],
    ["no colon", `Basic ${encode("docs-user")}`],
    ["bearer token", "Bearer abc"],
    ["garbage base64", "Basic !!!!"],
  ])("rejects %s", (_label, header) => {
    const { nextCalled, res } = run(header);
    expect(nextCalled).toBe(false);
    expect(res.statusCode).toBe(401);
    expect(res.headers["WWW-Authenticate"]).toContain("Basic realm=");
  });

  it("does not echo the expected credentials in the response", () => {
    const { res } = run("Basic nope");
    expect(JSON.stringify(res.body)).not.toContain("a-long-enough-password");
  });
});
