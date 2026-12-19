import { describe, expect, it } from "vitest";
import { createRateLimiter } from "@/lib/rate-limit";

describe("rate-limit", () => {
  it("blocks requests exceeding the per-IP hourly limit", () => {
    const limiter = createRateLimiter({ perIpPerHour: 2, dailyCap: 10 });
    const t0 = 1_000_000;

    expect(limiter.check("1.2.3.4", t0).allowed).toBe(true);
    expect(limiter.check("1.2.3.4", t0 + 1000).allowed).toBe(true);

    const blocked = limiter.check("1.2.3.4", t0 + 2000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe("ip_hourly_limit");

    // Different IP still allowed
    expect(limiter.check("5.6.7.8", t0 + 2000).allowed).toBe(true);

    // Resets after 1 hour
    expect(limiter.check("1.2.3.4", t0 + 60 * 60 * 1000 + 1).allowed).toBe(true);
  });

  it("blocks requests when the daily cap is hit", () => {
    const limiter = createRateLimiter({ perIpPerHour: 10, dailyCap: 2 });
    const t0 = 2_000_000;

    expect(limiter.check("1.1.1.1", t0).allowed).toBe(true);
    expect(limiter.check("2.2.2.2", t0).allowed).toBe(true);

    const blocked = limiter.check("3.3.3.3", t0);
    expect(blocked.allowed).toBe(false);
    expect(blocked.reason).toBe("daily_cap");
  });
});
