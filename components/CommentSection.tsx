import Link from "next/link";
import { getComments, MAX_COMMENTS } from "@/lib/comments";
import { getProfile } from "@/lib/profile";
import { withNext } from "@/lib/safe-next";
import { getUser } from "@/lib/supabase-server";
import { CommentForm } from "./CommentForm";
import { CommentList } from "./CommentList";

/** 공개된 글 아래의 댓글. 댓글에 문제가 생겨도 글은 읽을 수 있어야 한다. */
export async function CommentSection({ postId }: { postId: string }) {
  const user = await getUser();
  const [comments, profile] = await Promise.all([
    getComments(postId, user?.id),
    user &&
      getProfile(user).catch((error: unknown) => {
        console.error("[CommentSection]", error instanceof Error ? error.message : error);
        return null;
      }),
  ]);

  return (
    <section aria-labelledby="comments-heading" className="mt-10 border-t border-silver pt-8">
      <h2 id="comments-heading" className="font-title text-2xl">
        댓글
        {comments && comments.length > 0 && (
          <span className="ml-2 font-sans text-base text-ash tabular-nums">{comments.length}</span>
        )}
      </h2>
      {comments ? (
        <>
          {comments.length >= MAX_COMMENTS && (
            <p className="mt-3 text-sm text-ash">최근 댓글 {MAX_COMMENTS}개를 보여 줍니다.</p>
          )}
          <CommentList comments={comments} />
          {user ? (
            <CommentForm postId={postId} nickname={profile?.nickname} />
          ) : (
            <p className="mt-6 text-[0.9375rem] text-ash">
              댓글을 남기려면{" "}
              <Link href={withNext("/login", `/posts/${postId}`)} className="link-inline">
                로그인
              </Link>
              해 주세요.
            </p>
          )}
        </>
      ) : (
        <p className="mt-4 text-[0.9375rem] text-ash">
          댓글을 불러오지 못했습니다. 잠시 후 다시 열어 주세요.
        </p>
      )}
    </section>
  );
}
