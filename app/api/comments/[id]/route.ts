import { fail, notConfigured } from "@/lib/api";
import { needLogin } from "@/lib/own-posts";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getUser } from "@/lib/supabase-server";
import { isUuid } from "@/lib/validation";

/** 내 댓글을 지운다. 남의 댓글인지 없는 댓글인지는 구분해 주지 않는다. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const missing = () => fail(404, "내가 쓴 댓글이 아니거나 없는 댓글입니다.");
  if (!isUuid(id)) return missing();
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const user = await getUser();
  if (!user) return needLogin();

  const { data, error } = await supabase
    .from("comments")
    .delete()
    .eq("id", id)
    .eq("author_id", user.id)
    .select("id");
  if (error) {
    console.error("[DELETE /api/comments/:id]", error.message);
    return fail(500, "댓글을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  return data.length ? Response.json({ ok: true }) : missing();
}
