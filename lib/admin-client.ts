import { useSyncExternalStore } from "react";

const KEY = "grimoire:admin-secret";
const CHANGED = "grimoire:admin-secret-changed";

/** 관리자 비밀값은 이 탭의 sessionStorage에만 둔다. */
export function saveSecret(secret: string | null) {
  if (secret === null) sessionStorage.removeItem(KEY);
  else sessionStorage.setItem(KEY, secret);
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(notify: () => void) {
  window.addEventListener(CHANGED, notify);
  return () => window.removeEventListener(CHANGED, notify);
}

/** undefined: 아직 확인 전(서버 렌더링), null: 로그인 전 */
export const useSecret = () =>
  useSyncExternalStore<string | null | undefined>(
    subscribe,
    () => sessionStorage.getItem(KEY),
    () => undefined,
  );

export class AdminError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export async function adminFetch<T>(
  secret: string,
  { path = "", query = "", method = "GET", body }: { path?: string; query?: string; method?: string; body?: object } = {},
): Promise<T> {
  // 헤더에는 영문·숫자·기호만 실을 수 있다.
  if (!/^[\x21-\x7e]+$/.test(secret)) throw new AdminError("비밀값이 맞지 않습니다.", 401);
  let response: Response;
  try {
    response = await fetch(`/api/admin${path}${query}`, {
      method,
      headers: { "x-admin-secret": secret, "Content-Type": "application/json" },
      body: body && JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new AdminError("서버에 연결하지 못했습니다. 다시 시도해 주세요.", 0);
  }
  const result = await response.json().catch(() => null);
  if (response.status === 401) throw new AdminError("비밀값이 맞지 않습니다.", 401);
  if (!response.ok || !result)
    throw new AdminError(result?.error ?? "처리하지 못했습니다.", response.status);
  return result as T;
}
