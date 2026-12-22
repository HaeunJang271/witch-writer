import { fail, notConfigured } from "@/lib/api";
import { clientIp, isLimited } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { isUuid } from "@/lib/validation";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!isUuid(id)) return fail(404, "글을 찾을 수 없습니다.");

  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();

  if (isLimited(`like:${clientIp(request)}`, 30, 60_000))
    return fail(429, "잠시 후 다시 시도해 주세요.");

  const { data, error } = await supabase.rpc("increment_post_likes", { post_id: id });
  if (error) {
    console.error("[POST /api/posts/:id/like]", error.message);
    return fail(500, "공감을 남기지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  if (data === null) return fail(404, "글을 찾을 수 없습니다.");
  return Response.json({ likes: data as number });
}
