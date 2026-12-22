/** 로그인 뒤 돌아갈 주소. 다른 사이트로 보내는 값은 버린다. */
export function safeNext(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/")) return "/";
  try {
    const url = new URL(value, "http://site.invalid");
    if (url.origin !== "http://site.invalid") return "/";
    const path = url.pathname + url.search;
    // "/.//evil.com"처럼 정리한 뒤에 //로 시작하는 주소도 막는다.
    return path.startsWith("//") ? "/" : path;
  } catch {
    return "/";
  }
}

export const withNext = (path: string, next: string) =>
  next === "/" ? path : `${path}?next=${encodeURIComponent(next)}`;
