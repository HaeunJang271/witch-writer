import "server-only";
import type { User } from "@supabase/supabase-js";
import { DEFAULT_AUTHOR } from "./constants";
import { getSupabaseAdmin } from "./supabase-admin";
import type { Profile } from "./types";
import { validateProfile } from "./validation";

const COLUMNS = "nickname, bio, sns_link";

/**
 * 프로필을 읽는다. 없으면 가입할 때 적은 값으로 만든다.
 * 이메일 인증을 켜면 가입 직후에는 세션이 없어서, 처음 로그인했을 때 만들어야 한다.
 */
export async function getProfile(user: User): Promise<Profile> {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase가 설정되지 않았습니다.");
  const query = () => supabase.from("profiles").select(COLUMNS).eq("id", user.id);

  const found = await query().maybeSingle();
  if (found.error) throw new Error(`프로필을 불러오지 못했습니다: ${found.error.message}`);
  if (found.data) return found.data;

  // user_metadata는 사용자가 마음대로 바꿀 수 있으므로 다시 검증한다.
  const { nickname, sns_link } = user.user_metadata;
  const full = validateProfile({ nickname, sns_link });
  const nameOnly = validateProfile({ nickname });
  const value = full.ok
    ? full.value
    : nameOnly.ok
      ? nameOnly.value
      : { nickname: DEFAULT_AUTHOR, bio: null, sns_link: null };
  const created = await supabase
    .from("profiles")
    .upsert({ id: user.id, ...value }, { onConflict: "id", ignoreDuplicates: true })
    .select(COLUMNS);
  if (created.error) throw new Error(`프로필을 만들지 못했습니다: ${created.error.message}`);
  if (created.data.length > 0) return created.data[0];

  // 동시에 온 다른 요청이 먼저 만들었다. 한 번 그리는 동안 같은 GET은 첫 결과를 다시 쓰므로,
  // signal을 붙여 새로 읽는다.
  const again = await query().abortSignal(AbortSignal.timeout(8000)).maybeSingle();
  if (!again.data) throw new Error("프로필을 만들지 못했습니다.");
  return again.data;
}
