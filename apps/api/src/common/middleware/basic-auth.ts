import { timingSafeEqual as nodeTimingSafeEqual, createHash } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

/**
 * HTTP Basic auth for a small number of internal routes (currently /docs).
 *
 * Credentials are compared through SHA-256 digests of fixed length so the
 * comparison is constant time regardless of input length: `timingSafeEqual`
 * throws on length mismatch, which would itself leak the secret's length.
 */
function sameSecret(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return nodeTimingSafeEqual(ha, hb);
}

export function basicAuth(expectedUser: string, expectedPassword: string) {
  return function basicAuthMiddleware(req: Request, res: Response, next: NextFunction): void {
    const header = req.headers.authorization ?? "";
    const [scheme, encoded] = header.split(" ");

    if (scheme?.toLowerCase() === "basic" && encoded) {
      const decoded = Buffer.from(encoded, "base64").toString("utf8");
      // Only the first colon separates the two: a password may contain colons.
      const separator = decoded.indexOf(":");
      const user = separator === -1 ? decoded : decoded.slice(0, separator);
      const password = separator === -1 ? "" : decoded.slice(separator + 1);

      if (sameSecret(user, expectedUser) && sameSecret(password, expectedPassword)) {
        next();
        return;
      }
    }

    // `realm` without `charset` keeps old browsers from mangling non-ASCII passwords.
    res.setHeader("WWW-Authenticate", 'Basic realm="Aurevia API docs", charset="UTF-8"');
    res.status(401).json({
      success: false,
      error: { code: "UNAUTHORIZED", message: "Authentication required." },
    });
  };
}
