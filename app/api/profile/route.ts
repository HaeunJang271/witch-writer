import { fail, notConfigured, readJson } from "@/lib/api";
import { refuseBlocked } from "@/lib/blocks";
import { needLogin } from "@/lib/own-posts";
import { getProfile } from "@/lib/profile";
import { isLimited } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getUser } from "@/lib/supabase-server";
import { validateProfile } from "@/lib/validation";

/** 가입 직후 프로필을 만든다. 이미 있으면 그대로 둔다. */
export async function POST() {
  const user = await getUser();
  if (!user) return needLogin();
  try {
    return Response.json({ profile: await getProfile(user) });
  } catch (error) {
    console.error("[POST /api/profile]", error instanceof Error ? error.message : error);
    return fail(500, "프로필을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
}

export async function PATCH(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const user = await getUser();
  if (!user) return needLogin();
  const refused = await refuseBlocked(user.id);
  if (refused) return refused;

  const body = await readJson(request);
  if (!body) return fail(400, "요청 형식이 올바르지 않습니다.");
  const result = validateProfile(body);
  if (!result.ok)
    return fail(400, "입력한 내용을 확인해 주세요.", { errors: result.errors });
  if (isLimited(`profile:${user.id}`, 20, 60_000))
    return fail(429, "너무 자주 고치고 있습니다. 잠시 후 다시 시도해 주세요.");

  // role은 validateProfile이 돌려주지 않으므로 여기서 바꿀 수 없다.
  const { data, error } = await supabase
    .from("profiles")
    .upsert({ id: user.id, ...result.value }, { onConflict: "id" })
    .select("nickname, bio, sns_link")
    .single();
  if (error) {
    console.error("[PATCH /api/profile]", error.message);
    return fail(500, "프로필을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  // 이미 쓴 글과 댓글에도 새 닉네임이 나오게 한다. 실패하면 다시 저장할 때 마저 바뀐다.
  const renamed = await Promise.all(
    ["posts", "comments"].map((table) =>
      supabase
        .from(table)
        .update({ author_name: data.nickname })
        .eq("author_id", user.id)
        .neq("author_name", data.nickname),
    ),
  );
  const problem = renamed.find((result) => result.error)?.error;
  if (problem) {
    console.error("[PATCH /api/profile]", problem.message);
    return fail(500, "프로필은 저장했지만 이미 쓴 글의 이름을 다 바꾸지 못했습니다. 다시 저장해 주세요.");
  }
  return Response.json({ profile: data });
}
