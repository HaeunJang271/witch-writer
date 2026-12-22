import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { withNext } from "@/lib/safe-next";

// Next.js 16에서 middleware.ts가 proxy.ts로 이름이 바뀌었다.
const PRIVATE = /^\/(write|mypage)(\/|$)|^\/posts\/[^/]+\/edit\/?$/;

/**
 * 세션 쿠키를 갱신하고, 로그인이 필요한 화면이면 로그인으로 보낸다.
 * 화면 안내용 확인일 뿐이다. 실제 권한은 각 페이지와 API가 다시 확인한다.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });
  let signedIn = false;

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const hasSession = request.cookies.getAll().some(({ name }) => /^sb-.+-auth-token/.test(name));

  if (url && key && hasSession) {
    const supabase = createServerClient(url, key, {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll(list, headers) {
          for (const { name, value } of list) request.cookies.set(name, value);
          response = NextResponse.next({ request });
          for (const { name, value, options } of list) response.cookies.set(name, value, options);
          for (const [name, value] of Object.entries(headers)) response.headers.set(name, value);
        },
      },
    });
    const { data } = await supabase.auth.getClaims();
    signedIn = Boolean(data?.claims);
  }

  const { pathname, search } = request.nextUrl;
  if (signedIn || !PRIVATE.test(pathname)) return response;

  const redirect = NextResponse.redirect(
    new URL(withNext("/login", pathname + search), request.nextUrl),
  );
  for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
  return redirect;
}

export const config = {
  // API는 스스로 세션을 확인하고, 점이 있는 주소는 정적 파일이다.
  matcher: ["/((?!api/|_next/|.*\\..*).*)"],
};
