import "server-only";
import { createServerClient } from "@supabase/ssr";
import type { User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";

/** 요청한 사람의 세션 쿠키를 쓰는 클라이언트. 요청마다 새로 만든다. */
export async function getServerSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  // 인증 라이브러리가 만료를 보려고 현재 시각을 읽으므로, 미리 렌더링할 때는 실행하지 않는다.
  await connection();
  const store = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => store.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list) store.set(name, value, options);
        } catch {
          // 서버 컴포넌트에서는 쿠키를 쓸 수 없다. 갱신은 proxy.ts가 맡는다.
        }
      },
    },
  });
}

/** 로그인한 사용자. 쿠키를 그대로 믿지 않고 Supabase Auth 서버에 확인한다. */
export const getUser = cache(async (): Promise<User | null> => {
  const supabase = await getServerSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getUser();
  return data.user;
});
