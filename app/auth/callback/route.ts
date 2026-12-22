import { getProfile } from "@/lib/profile";
import { getServerSupabase } from "@/lib/supabase-server";

const goTo = (path: string) => new Response(null, { status: 303, headers: { Location: path } });

/** 가입 확인과 비밀번호 재설정 메일의 링크가 돌아오는 주소. 세션을 만들고 알맞은 화면으로 보낸다. */
export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const supabase = await getServerSupabase();

  // 메일 양식을 바꿔 token_hash를 직접 보내면, 메일을 요청하지 않은 브라우저에서도 열린다.
  const tokenHash = params.get("token_hash");
  if (tokenHash && params.get("type") === "recovery") {
    const result = await supabase?.auth.verifyOtp({ type: "recovery", token_hash: tokenHash });
    return goTo(result?.data.session ? "/reset-password" : "/forgot-password?notice=expired");
  }

  const code = params.get("code");
  // 만료된 링크이거나, 메일을 요청한 브라우저가 아닌 곳에서 열면 세션을 만들 수 없다.
  if (!code || !supabase) return goTo("/login?notice=link");
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) return goTo("/login?notice=link");
  // 재설정을 요청할 때 브라우저에 남긴 표시로 구별한다.
  if ("redirectType" in data && data.redirectType === "recovery") return goTo("/reset-password");

  try {
    await getProfile(data.user);
  } catch (cause) {
    // 프로필은 글을 쓰거나 내 서재를 열 때 다시 만든다.
    console.error("[/auth/callback]", cause instanceof Error ? cause.message : cause);
  }
  return goTo("/");
}
