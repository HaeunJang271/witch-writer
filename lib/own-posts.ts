import "server-only";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { fail, notConfigured } from "./api";
import { PUBLIC_COLUMNS } from "./posts";
import { getSupabaseAdmin } from "./supabase-admin";
import { getUser } from "./supabase-server";
import type { OwnPost } from "./types";
import { isUuid } from "./validation";

/*
 * author_id는 공개 역할이 읽지 못하는 컬럼이라 service_role로 조회한다.
 * userId에는 반드시 getUser()로 확인한 값만 넣는다.
 */
const COLUMNS = `${PUBLIC_COLUMNS}, status`;

/** 한 화면에 보여 주는 내 글 수 */
const MAX_OWN_POSTS = 500;

export async function getOwnPosts(userId: string): Promise<OwnPost[]> {
  const supabase = getSupabaseAdmin();
  if (!supabase) throw new Error("Supabase가 설정되지 않았습니다.");
  const { data, error } = await supabase
    .from("posts")
    .select(COLUMNS)
    .eq("author_id", userId)
    .order("created_at", { ascending: false })
    .order("id")
    .limit(MAX_OWN_POSTS);
  if (error) throw new Error(`내 글을 불러오지 못했습니다: ${error.message}`);
  return data as OwnPost[];
}

export async function getOwnPost(userId: string, id: string): Promise<OwnPost | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase || !isUuid(id)) return null;
  const { data, error } = await supabase
    .from("posts")
    .select(COLUMNS)
    .eq("id", id)
    .eq("author_id", userId)
    .maybeSingle();
  if (error) throw new Error(`글을 불러오지 못했습니다: ${error.message}`);
  return data as OwnPost | null;
}

type Result =
  | { ok: true; supabase: SupabaseClient; user: User; post: OwnPost }
  | { ok: false; response: Response };

const stop = (response: Response): Result => ({ ok: false, response });

export const needLogin = () => fail(401, "로그인이 필요합니다.");

/** 수정·삭제 API용. 로그인한 사람이 쓴 글일 때만 통과한다. */
export async function openOwnPost(id: string): Promise<Result> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return stop(notConfigured());
  const user = await getUser();
  if (!user) return stop(needLogin());
  try {
    const post = await getOwnPost(user.id, id);
    // 남의 글인지 없는 글인지 구분해 주지 않는다. 비공개 글이 있다는 사실이 드러난다.
    return post
      ? { ok: true, supabase, user, post }
      : stop(fail(404, "내가 쓴 글이 아니거나 없는 글입니다."));
  } catch (error) {
    console.error("[openOwnPost]", error instanceof Error ? error.message : error);
    return stop(fail(500, "글을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요."));
  }
}
