import { createBrowserClient } from "@supabase/ssr";

/** 로그인·회원가입·로그아웃·비밀번호 재설정 전용. 글과 프로필은 서버 API로만 바꾼다. */
export function getBrowserSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return url && key ? createBrowserClient(url, key) : null;
}
