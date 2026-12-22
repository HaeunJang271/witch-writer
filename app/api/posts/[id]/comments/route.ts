import { fail, notConfigured, readJson } from "@/lib/api";
import { refuseBlocked } from "@/lib/blocks";
import { needLogin } from "@/lib/own-posts";
import { getProfile } from "@/lib/profile";
import { notifyComment } from "@/lib/push";
import { isLimited } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getUser } from "@/lib/supabase-server";
import { isUuid, validateComment } from "@/lib/validation";

/** 공개된 글에 댓글을 단다. 이름은 프로필 닉네임이다. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const missing = () => fail(404, "글을 찾을 수 없습니다.");
  if (!isUuid(id)) return missing();
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const user = await getUser();
  if (!user) return needLogin();
  const refused = await refuseBlocked(user.id);
  if (refused) return refused;

  const checked = validateComment((await readJson(request))?.content);
  if (!checked.ok) return fail(400, checked.error);
  if (isLimited(`comment:${user.id}`, 10, 60_000))
    return fail(429, "댓글을 너무 자주 남기고 있습니다. 잠시 후 다시 시도해 주세요.");

  const failed = (cause: unknown) => {
    console.error("[POST /api/posts/:id/comments]", cause);
    return fail(500, "댓글을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  };
  const post = await supabase
    .from("posts")
    .select("title")
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();
  if (post.error) return failed(post.error.message);
  if (!post.data) return missing();

  let nickname: string;
  try {
    ({ nickname } = await getProfile(user));
  } catch (error) {
    return failed(error instanceof Error ? error.message : error);
  }
  const { error } = await supabase
    .from("comments")
    .insert({ post_id: id, author_id: user.id, author_name: nickname, content: checked.value });
  if (error) return failed(error.message);

  notifyComment({ title: post.data.title, authorName: nickname, content: checked.value });
  return Response.json({ ok: true }, { status: 201 });
}
