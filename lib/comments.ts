import "server-only";
import { getSupabaseAdmin } from "./supabase-admin";
import type { Comment } from "./types";

/** 한 화면에 보여 주는 댓글 수. 넘으면 최근 것만 보여 준다. */
export const MAX_COMMENTS = 300;

/**
 * 공개된 글인지 확인한 뒤에만 부른다. 불러오지 못하면 null.
 * author_id는 내 댓글과 글쓴이의 댓글을 가리는 데만 쓰고 밖으로 내보내지 않는다.
 */
export async function getComments(postId: string, userId?: string): Promise<Comment[] | null> {
  const supabase = getSupabaseAdmin();
  if (!supabase) return null;
  const [{ data, error }, post] = await Promise.all([
    supabase
      .from("comments")
      .select("id, author_id, author_name, content, created_at")
      .eq("post_id", postId)
      .order("created_at", { ascending: false })
      .order("id")
      .limit(MAX_COMMENTS),
    supabase.from("posts").select("author_id").eq("id", postId).maybeSingle(),
  ]);
  if (error) {
    console.error("[getComments]", error.message);
    return null;
  }
  // 확인하지 못했거나 탈퇴한 사람의 글이면 표시만 생략한다.
  const writer: string | null = post.data?.author_id ?? null;
  return data
    .map(({ author_id, ...comment }) => ({
      ...comment,
      mine: Boolean(userId) && author_id === userId,
      by_author: writer !== null && author_id === writer,
    }))
    .reverse();
}
