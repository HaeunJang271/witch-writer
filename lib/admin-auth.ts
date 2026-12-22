import "server-only";
import { fail } from "./api";
import { safeEqual } from "./secrets";

/** x-admin-secret 헤더 확인. ADMIN_SECRET이 비어 있으면 아무도 통과하지 못한다. */
export function isAdmin(request: Request): boolean {
  const secret = process.env.ADMIN_SECRET;
  const given = request.headers.get("x-admin-secret");
  return Boolean(secret && given && safeEqual(given, secret));
}

export const denied = () => fail(401, "권한이 없습니다.");
