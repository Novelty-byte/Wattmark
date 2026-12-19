interface WindowState {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  allowed: boolean;
  reason?: "ip_hourly_limit" | "daily_cap";
  retryAfterSeconds?: number;
  remainingIpHourly: number;
  remainingDaily: number;
}

export interface RateLimitConfig {
  perIpPerHour: number;
  dailyCap: number;
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export function getRateLimitConfig(): RateLimitConfig {
  return {
    perIpPerHour: parsePositiveInt(process.env.RATE_LIMIT_PER_IP_PER_HOUR, 30),
    dailyCap: parsePositiveInt(process.env.DAILY_EXTRACT_CAP, 300),
  };
}

/**
 * Lightweight in-memory rate limiter for single-instance/serverless burst protection.
 * No PII is logged; IP keys live only in memory until the hourly window expires.
 */
export function createRateLimiter(config?: Partial<RateLimitConfig>) {
  const ipBuckets = new Map<string, WindowState>();
  let dailyBucket: WindowState = { count: 0, resetAt: 0 };

  const resolveLimits = (): RateLimitConfig => {
    const env = getRateLimitConfig();
    return {
      perIpPerHour: config?.perIpPerHour ?? env.perIpPerHour,
      dailyCap: config?.dailyCap ?? env.dailyCap,
    };
  };

  function check(ip: string, now = Date.now()): RateLimitResult {
    const limits = resolveLimits();

    if (dailyBucket.resetAt <= now) {
      dailyBucket = { count: 0, resetAt: now + DAY_MS };
    }

    // Prune expired IP buckets opportunistically
    if (ipBuckets.size > 500) {
      for (const [key, bucket] of ipBuckets.entries()) {
        if (bucket.resetAt <= now) {
          ipBuckets.delete(key);
        }
      }
    }

    let ipBucket = ipBuckets.get(ip);
    if (!ipBucket || ipBucket.resetAt <= now) {
      ipBucket = { count: 0, resetAt: now + HOUR_MS };
      ipBuckets.set(ip, ipBucket);
    }

    if (dailyBucket.count >= limits.dailyCap) {
      return {
        allowed: false,
        reason: "daily_cap",
        retryAfterSeconds: Math.max(1, Math.ceil((dailyBucket.resetAt - now) / 1000)),
        remainingIpHourly: Math.max(0, limits.perIpPerHour - ipBucket.count),
        remainingDaily: 0,
      };
    }

    if (ipBucket.count >= limits.perIpPerHour) {
      return {
        allowed: false,
        reason: "ip_hourly_limit",
        retryAfterSeconds: Math.max(1, Math.ceil((ipBucket.resetAt - now) / 1000)),
        remainingIpHourly: 0,
        remainingDaily: Math.max(0, limits.dailyCap - dailyBucket.count),
      };
    }

    dailyBucket.count += 1;
    ipBucket.count += 1;

    return {
      allowed: true,
      remainingIpHourly: Math.max(0, limits.perIpPerHour - ipBucket.count),
      remainingDaily: Math.max(0, limits.dailyCap - dailyBucket.count),
    };
  }

  return { check };
}

export const extractRateLimiter = createRateLimiter();

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "unknown";
}
