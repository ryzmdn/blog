import { timingSafeEqual } from "node:crypto";

export function extractApiKey(headers: Headers): string | null {
  const authorization = headers.get("authorization")?.trim();
  if (authorization) {
    const match = /^Bearer\s+(.+)$/i.exec(authorization);
    if (match?.[1]) {
      return match[1].trim();
    }
  }

  const xApiKey = headers.get("x-api-key")?.trim();
  if (xApiKey) {
    return xApiKey;
  }

  return null;
}

export function isValidApiKey(
  provided: string | null | undefined,
  expected: string | null | undefined
): boolean {
  const providedKey = provided?.trim() ?? "";
  const expectedKey = expected?.trim() ?? "";

  if (!providedKey || !expectedKey) {
    return false;
  }

  const providedBuf = Buffer.from(providedKey, "utf8");
  const expectedBuf = Buffer.from(expectedKey, "utf8");

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  return timingSafeEqual(providedBuf, expectedBuf);
}

export function verifyRequestApiKey(
  request: Request
): { ok: true } | { ok: false; status: 401 | 503; error: string } {
  const expectedKey = process.env.BLOG_API_SECRET_KEY?.trim();
  if (!expectedKey) {
    return {
      ok: false,
      status: 503,
      error: "API secret key is not configured on the server.",
    };
  }

  const providedKey = extractApiKey(request.headers);
  if (!isValidApiKey(providedKey, expectedKey)) {
    return {
      ok: false,
      status: 401,
      error: "Unauthorized. Provide a valid Bearer token or x-api-key header.",
    };
  }

  return { ok: true };
}
