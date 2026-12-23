import { randomUUID } from "node:crypto";
import { fail, notConfigured, readJson } from "@/lib/api";
import { refuseBlocked } from "@/lib/blocks";
import { BOARD_GONE, boardGone, getBoards } from "@/lib/boards";
import { needLogin } from "@/lib/own-posts";
import { getProfile } from "@/lib/profile";
import { notifyAdmin } from "@/lib/push";
import { isLimited } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getUser } from "@/lib/supabase-server";
import type { Board, Profile } from "@/lib/types";
import { validatePost } from "@/lib/validation";

export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const user = await getUser();
  if (!user) return needLogin();
  const refused = await refuseBlocked(user.id);
  if (refused) return refused;

  const body = await readJson(request);
  if (!body) return fail(400, "요청 형식이 올바르지 않습니다.");

  let profile: Profile;
  let boards: Board[];
  try {
    [profile, { boards }] = await Promise.all([getProfile(user), getBoards()]);
  } catch (error) {
    console.error("[POST /api/posts]", error instanceof Error ? error.message : error);
    return fail(500, "글을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  const result = validatePost(body, boards, profile);
  if (!result.ok)
    return fail(400, "입력한 내용을 확인해 주세요.", { errors: result.errors });

  if (isLimited(`create:${user.id}`, 5, 60_000))
    return fail(429, "글을 너무 자주 올리고 있습니다. 잠시 후 다시 시도해 주세요.");

  const post = result.value;
  const id = randomUUID();
  // 바로 공개한다. 요청에 들어온 status는 쓰지 않는다.
  const status = "approved";
  const { error } = await supabase
    .from("posts")
    .insert({ id, ...post, author_id: user.id, status });

  if (error?.code === BOARD_GONE) return boardGone();
  if (error) {
    console.error("[POST /api/posts]", error.message);
    return fail(500, "글을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  notifyAdmin({
    id,
    title: post.title,
    authorName: post.author_name,
    category: post.category,
  });
  return Response.json({ id, status }, { status: 201 });
}
