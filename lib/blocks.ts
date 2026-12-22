import "server-only";
import { fail } from "./api";
import { getSupabaseAdmin } from "./supabase-admin";

/** 없는 컬럼이라는 오류인지. 읽을 때(42703)와 쓸 때(PGRST204) 코드가 다르다. stage7.sql을 실행하기 전이다. */
export const isMissingColumn = (code?: string) => code === "42703" || code === "PGRST204";

/** 운영자가 차단한 회원인지 확인한다. userId에는 getUser()로 확인한 값만 넣는다. */
export async function isBlocked(userId: string): Promise<boolean> {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase가 설정되지 않았습니다.");
  const { data, error } = await supabase
    .from("profiles")
    .select("blocked_at")
    .eq("id", userId)
    .maybeSingle();
  // 컬럼이 없으면 차단된 사람도 없다. SQL을 실행하기 전에도 글쓰기는 되어야 한다.
  if (isMissingColumn(error?.code)) return false;
  if (error) throw new Error(`차단 여부를 확인하지 못했습니다: ${error.message}`);
  return Boolean(data?.blocked_at);
}

/** 쓰기 API용. 차단된 회원이면 돌려보낼 응답을, 아니면 null을 준다. 확인하지 못해도 막는다. */
export async function refuseBlocked(userId: string): Promise<Response | null> {
  try {
    return (await isBlocked(userId))
      ? fail(403, "운영자가 이용을 제한한 계정이라 글과 댓글을 쓰거나 고칠 수 없습니다.")
      : null;
  } catch (error) {
    console.error("[refuseBlocked]", error instanceof Error ? error.message : error);
    return fail(500, "계정을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
}
