import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  resetRateLimitBuckets,
} from "@/lib/security/rate-limit";

describe("Rate Limiter", () => {
  beforeEach(() => {
    resetRateLimitBuckets();
  });

  it("allows requests within limit and blocks excess with retryAfterSec", () => {
    const makeReq = () =>
      new Request("http://localhost:3000/api/newsletter", {
        headers: { "x-forwarded-for": "203.0.113.10" },
      });

    expect(
      checkRateLimit(makeReq(), { key: "test", limit: 2, windowMs: 60_000 })
        .allowed
    ).toBe(true);
    expect(
      checkRateLimit(makeReq(), { key: "test", limit: 2, windowMs: 60_000 })
        .allowed
    ).toBe(true);

    const blocked = checkRateLimit(makeReq(), {
      key: "test",
      limit: 2,
      windowMs: 60_000,
    });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);
  });
});
