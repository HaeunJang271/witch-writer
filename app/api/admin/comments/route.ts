import { denied, isAdmin } from "@/lib/admin-auth";
import { fail, notConfigured, readJson } from "@/lib/api";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { isUuid } from "@/lib/validation";

/** 관리자용 댓글 API. GET ?limit=50 최근 댓글, DELETE { "id": ... } 삭제 */

function failed(message: string) {
  console.error("[/api/admin/comments]", message);
  return fail(500, "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.");
}

export async function GET(request: Request) {
  if (!isAdmin(request)) return denied();
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const given = Number(new URL(request.url).searchParams.get("limit"));
  const limit = Math.min(Math.max(Math.trunc(given) || 50, 1), 900);
  const { data, error } = await supabase
    .from("comments")
    .select("id, post_id, author_id, author_name, content, created_at, posts(title)")
    .order("created_at", { ascending: false })
    .order("id")
    .range(0, limit);
  if (error) return failed(error.message);
  return Response.json({ comments: data.slice(0, limit), hasMore: data.length > limit });
}

export async function DELETE(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  if (!isUuid(body?.id)) return fail(400, "댓글 id가 올바르지 않습니다.");
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const { data, error } = await supabase.from("comments").delete().eq("id", body.id).select("id");
  if (error) return failed(error.message);
  return data.length ? Response.json(data[0]) : fail(404, "이미 지워진 댓글입니다.");
}
