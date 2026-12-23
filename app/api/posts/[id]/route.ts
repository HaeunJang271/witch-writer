import { fail, readJson } from "@/lib/api";
import { refuseBlocked } from "@/lib/blocks";
import { BOARD_GONE, boardGone, getBoards } from "@/lib/boards";
import { removeUnusedImages } from "@/lib/image-cleanup";
import { openOwnPost } from "@/lib/own-posts";
import { getProfile } from "@/lib/profile";
import { notifyAdmin } from "@/lib/push";
import { isLimited } from "@/lib/rate-limit";
import type { Board, Profile } from "@/lib/types";
import { validatePost } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

const saveFailed = (message: unknown) => {
  console.error("[PATCH /api/posts/:id]", message);
  return fail(500, "글을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
};

/** 작성자가 자기 글을 고친다. 공개 상태는 바꾸지 않으므로, 운영자가 숨긴 글은 고쳐도 숨겨져 있다. */
export async function PATCH(request: Request, { params }: Context) {
  const opened = await openOwnPost((await params).id);
  if (!opened.ok) return opened.response;
  const { supabase, user, post } = opened;
  // 지우는 일은 막지 않는다. 자기 글은 언제든 내릴 수 있어야 한다.
  const refused = await refuseBlocked(user.id);
  if (refused) return refused;

  const body = await readJson(request);
  if (!body) return fail(400, "요청 형식이 올바르지 않습니다.");
  let profile: Profile;
  let boards: Board[];
  try {
    [profile, { boards }] = await Promise.all([getProfile(user), getBoards()]);
  } catch (error) {
    return saveFailed(error instanceof Error ? error.message : error);
  }
  const result = validatePost(body, boards, profile);
  if (!result.ok)
    return fail(400, "입력한 내용을 확인해 주세요.", { errors: result.errors });
  const changes = result.value;

  if (isLimited(`edit:${user.id}`, 10, 60_000))
    return fail(429, "글을 너무 자주 고치고 있습니다. 잠시 후 다시 시도해 주세요.");

  const { data, error } = await supabase
    .from("posts")
    .update({ ...changes, edited_at: new Date().toISOString() })
    .eq("id", post.id)
    .eq("author_id", user.id)
    .select("id, status")
    .maybeSingle();
  if (error?.code === BOARD_GONE) return boardGone();
  if (error) return saveFailed(error.message);
  if (!data) return fail(404, "이미 삭제되었거나 없는 글입니다.");

  await removeUnusedImages(
    supabase,
    (post.image_urls ?? []).filter((url) => !changes.image_urls.includes(url)),
  );
  // 숨긴 글은 공개되지 않으므로 알리지 않는다.
  if (data.status === "approved")
    notifyAdmin({
      id: post.id,
      title: changes.title,
      authorName: changes.author_name,
      category: changes.category,
      edited: true,
    });
  return Response.json(data);
}

export async function DELETE(_request: Request, { params }: Context) {
  const opened = await openOwnPost((await params).id);
  if (!opened.ok) return opened.response;
  const { supabase, user, post } = opened;

  const { error } = await supabase
    .from("posts")
    .delete()
    .eq("id", post.id)
    .eq("author_id", user.id);
  if (error) {
    console.error("[DELETE /api/posts/:id]", error.message);
    return fail(500, "글을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  await removeUnusedImages(supabase, post.image_urls);
  return Response.json({ ok: true });
}
