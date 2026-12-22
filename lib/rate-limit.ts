import "server-only";

/**
 * 프로세스 메모리에 두는 간단한 횟수 제한.
 * 서버리스에서는 인스턴스마다 따로 세므로, 트래픽이 커지면 Redis 등으로 옮길 것.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

/** 이번 요청을 세고, 한도를 넘었으면 true. */
export function isLimited(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 5000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  bucket.count += 1;
  return bucket.count > max;
}

/** 세었던 요청 하나를 되돌린다. */
export function refund(key: string) {
  const bucket = buckets.get(key);
  if (bucket && bucket.count > 0) bucket.count -= 1;
}

export const clientIp = (request: Request) =>
  request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
