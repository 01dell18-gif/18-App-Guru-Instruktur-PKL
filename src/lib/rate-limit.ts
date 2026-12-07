interface Bucket {
  count: number;
  resetAt: number;
  lockedUntil: number;
}

const globalStore = globalThis as unknown as {
  __simPklRateBuckets?: Map<string, Bucket>;
};

const buckets =
  globalStore.__simPklRateBuckets ?? new Map<string, Bucket>();
globalStore.__simPklRateBuckets = buckets;

function cleanupExpired(now: number) {
  if (buckets.size < 500) return;
  for (const [key, b] of buckets.entries()) {
    if (b.resetAt < now && b.lockedUntil < now) {
      buckets.delete(key);
    }
  }
}

export function getClientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = req.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

export function checkRateLimit(key: string): {
  allowed: boolean;
  retryAfterSeconds: number;
  lockedUntil: Date | null;
} {
  const now = Date.now();
  cleanupExpired(now);
  const entry = buckets.get(key);
  if (!entry) {
    return { allowed: true, retryAfterSeconds: 0, lockedUntil: null };
  }
  if (entry.lockedUntil > now) {
    return {
      allowed: false,
      retryAfterSeconds: Math.ceil((entry.lockedUntil - now) / 1000),
      lockedUntil: new Date(entry.lockedUntil),
    };
  }
  if (entry.resetAt <= now) {
    buckets.delete(key);
  }
  return { allowed: true, retryAfterSeconds: 0, lockedUntil: null };
}

export function recordFailure(
  key: string,
  maxAttempts: number,
  windowMs: number,
  lockoutMs: number
): {
  attempts: number;
  remaining: number;
  locked: boolean;
  lockedUntil: Date | null;
} {
  const now = Date.now();
  const existing = buckets.get(key);
  const nextCount =
    existing && existing.resetAt > now ? existing.count + 1 : 1;

  if (nextCount >= maxAttempts) {
    const lockedUntil = now + lockoutMs;
    buckets.set(key, {
      count: 0,
      resetAt: lockedUntil,
      lockedUntil,
    });
    return {
      attempts: nextCount,
      remaining: 0,
      locked: true,
      lockedUntil: new Date(lockedUntil),
    };
  }

  buckets.set(key, {
    count: nextCount,
    resetAt: existing && existing.resetAt > now ? existing.resetAt : now + windowMs,
    lockedUntil: 0,
  });
  return {
    attempts: nextCount,
    remaining: maxAttempts - nextCount,
    locked: false,
    lockedUntil: null,
  };
}

export function clearRateLimit(key: string): void {
  buckets.delete(key);
}

export function clearRateLimitPrefix(prefix: string): void {
  for (const key of buckets.keys()) {
    if (key.startsWith(prefix)) {
      buckets.delete(key);
    }
  }
}
