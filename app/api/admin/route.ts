import { denied, isAdmin } from "@/lib/admin-auth";
import { fail, notConfigured, readJson } from "@/lib/api";
import { isMissingColumn } from "@/lib/blocks";
import { removeUnusedImages } from "@/lib/image-cleanup";
import { PUBLIC_COLUMNS } from "@/lib/posts";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import type { PostStatus } from "@/lib/types";
import { isUuid } from "@/lib/validation";

/**
 * 관리 API. 모든 요청에 x-admin-secret 헤더가 필요하다.
 *   GET    ?status=pending|approved&limit=50   목록과 숨긴 글 수(pendingCount)
 *   PATCH  { "id": ..., "status": "approved" | "pending", "edited_at"?: ... }
 *          edited_at을 함께 보내면, 그 뒤로 작성자가 글을 고쳤을 때 409로 멈춘다.
 *   DELETE { "id": ... }                       글과 첨부 이미지 삭제
 */

const isStatus = (value: unknown): value is PostStatus =>
  value === "pending" || value === "approved";

const missing = () => fail(404, "글을 찾을 수 없습니다.");

function failed(message: string) {
  console.error("[/api/admin]", message);
  return fail(500, "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.");
}

export async function GET(request: Request) {
  if (!isAdmin(request)) return denied();
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();

  const params = new URL(request.url).searchParams;
  const status = params.get("status") ?? "pending";
  if (!isStatus(status)) return fail(400, "status 값이 올바르지 않습니다.");
  const limit = Math.min(Math.max(Number(params.get("limit")) || 50, 1), 900);

  const columns = `${PUBLIC_COLUMNS}, status, edited_at, author_id`;
  // 고정한 글은 오래되어도 찾아서 풀 수 있게 맨 앞에 둔다.
  const pinnedFirst = () =>
    supabase
      .from("posts")
      .select(`${columns}, pinned_at`)
      .eq("status", status)
      .order("pinned_at", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false })
      .order("id")
      .range(0, limit);
  // stage8.sql을 실행하기 전에도 관리 화면은 열려야 한다.
  const withoutPins = () =>
    supabase
      .from("posts")
      .select(columns)
      .eq("status", status)
      .order("created_at", { ascending: false })
      .order("id")
      .range(0, limit);

  const [list, pending] = await Promise.all([
    pinnedFirst().then((result) =>
      isMissingColumn(result.error?.code) ? withoutPins() : result,
    ),
    supabase.from("posts").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const error = list.error ?? pending.error;
  if (error) return failed(error.message);
  const posts = list.data ?? [];
  return Response.json({
    posts: posts.slice(0, limit),
    hasMore: posts.length > limit,
    pendingCount: pending.count ?? 0,
  });
}

export async function PATCH(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  if (!isUuid(body?.id)) return fail(400, "글 id가 올바르지 않습니다.");
  if (!isStatus(body.status)) return fail(400, "status 값이 올바르지 않습니다.");
  const seen = body.edited_at;
  if (
    seen !== undefined &&
    seen !== null &&
    (typeof seen !== "string" || Number.isNaN(Date.parse(seen)))
  )
    return fail(400, "edited_at 값이 올바르지 않습니다.");
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();

  let update = supabase.from("posts").update({ status: body.status }).eq("id", body.id);
  if (seen !== undefined)
    update = seen === null ? update.is("edited_at", null) : update.eq("edited_at", seen);
  const { data, error } = await update.select("id, status");
  if (error) return failed(error.message);
  if (data.length) return Response.json(data[0]);
  if (seen === undefined) return missing();

  const found = await supabase.from("posts").select("id").eq("id", body.id).maybeSingle();
  if (found.error) return failed(found.error.message);
  return found.data
    ? fail(409, "그사이 작성자가 글을 고쳤습니다. 바뀐 내용을 다시 확인해 주세요.")
    : missing();
}

export async function DELETE(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  if (!isUuid(body?.id)) return fail(400, "글 id가 올바르지 않습니다.");
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();

  const { data, error } = await supabase
    .from("posts")
    .delete()
    .eq("id", body.id)
    .select("id, image_urls");
  if (error) return failed(error.message);
  if (data.length === 0) return missing();
  await removeUnusedImages(supabase, data[0].image_urls);
  return Response.json({ id: data[0].id });
}
