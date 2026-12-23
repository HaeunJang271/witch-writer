import { denied, isAdmin } from "@/lib/admin-auth";
import { fail, notConfigured, readJson } from "@/lib/api";
import { isMissingColumn } from "@/lib/blocks";
import { MAX_PINS } from "@/lib/constants";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { isUuid } from "@/lib/validation";

/** 관리자용 글 고정 API. PATCH { "id": ..., "pinned": true | false } */
export async function PATCH(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  if (!isUuid(body?.id)) return fail(400, "글 id가 올바르지 않습니다.");
  if (typeof body.pinned !== "boolean") return fail(400, "pinned 값이 올바르지 않습니다.");
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();

  // 개수는 DB 함수가 게시판을 잠그고 센다.
  const { data, error } = body.pinned
    ? await supabase.rpc("pin_post", { target_id: body.id })
    : await supabase.from("posts").update({ pinned_at: null }).eq("id", body.id).select("id");
  if (error) {
    console.error("[/api/admin/pins]", error.message);
    // PGRST202: 없는 함수
    return isMissingColumn(error.code) || error.code === "PGRST202"
      ? fail(503, "Supabase SQL Editor에서 supabase/stage8.sql을 먼저 실행해 주세요.")
      : fail(500, "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  if (data === "full")
    return fail(
      409,
      `이 게시판에는 이미 글 ${MAX_PINS}개가 고정되어 있습니다. 다른 글의 고정을 먼저 풀어 주세요.`,
    );
  if (data === "missing" || data?.length === 0) return fail(404, "공개 중인 글이 아닙니다.");
  return Response.json({ id: body.id, pinned: body.pinned });
}
