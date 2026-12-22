import { fail, readJson } from "@/lib/api";
import { removeUnusedImages } from "@/lib/image-cleanup";
import { openWithPin } from "@/lib/pin-auth";
import { PUBLIC_COLUMNS } from "@/lib/posts";
import { notifyPending } from "@/lib/push";
import { clientIp, isLimited } from "@/lib/rate-limit";
import { validatePost } from "@/lib/validation";

type Context = { params: Promise<{ id: string }> };

/** 작성자가 PIN으로 글을 고친다. 고친 글은 반드시 다시 승인을 받는다. */
export async function PATCH(request: Request, { params }: Context) {
  const body = await readJson(request);
  if (!body) return fail(400, "요청 형식이 올바르지 않습니다.");
  const result = validatePost(body);
  if (!result.ok)
    return fail(400, "입력한 내용을 확인해 주세요.", { errors: result.errors });

  const { pin, ...changes } = result.value;
  const opened = await openWithPin(request, (await params).id, pin);
  if (!opened.ok) return opened.response;
  const { supabase, post } = opened;

  if (isLimited(`edit:${clientIp(request)}`, 10, 60_000))
    return fail(429, "글을 너무 자주 고치고 있습니다. 잠시 후 다시 시도해 주세요.");

  const { data, error } = await supabase
    .from("posts")
    .update({ ...changes, status: "pending", edited_at: new Date().toISOString() })
    .eq("id", post.id)
    .select(`${PUBLIC_COLUMNS}, status`)
    .maybeSingle();
  if (error) {
    console.error("[PATCH /api/posts/:id]", error.message);
    return fail(500, "글을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  if (!data) return fail(404, "이미 삭제되었거나 없는 글입니다.");

  await removeUnusedImages(
    supabase,
    (post.image_urls ?? []).filter((url) => !changes.image_urls.includes(url)),
  );
  // 이미 대기 중이던 글은 처음 접수할 때 알렸다.
  if (post.status === "approved")
    notifyPending({
      id: post.id,
      title: changes.title,
      authorName: changes.author_name,
      category: changes.category,
      edited: true,
    });
  return Response.json({ post: data });
}

export async function DELETE(request: Request, { params }: Context) {
  const body = await readJson(request);
  const opened = await openWithPin(request, (await params).id, body?.pin);
  if (!opened.ok) return opened.response;
  const { supabase, post } = opened;

  const { error } = await supabase.from("posts").delete().eq("id", post.id);
  if (error) {
    console.error("[DELETE /api/posts/:id]", error.message);
    return fail(500, "글을 삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  await removeUnusedImages(supabase, post.image_urls);
  return Response.json({ ok: true });
}
