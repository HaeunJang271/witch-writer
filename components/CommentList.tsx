"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import type { Comment } from "@/lib/types";
import { ConfirmDelete, requestDelete } from "./DeleteDialog";

export function CommentList({ comments }: { comments: Comment[] }) {
  const router = useRouter();
  const [deleting, setDeleting] = useState<Comment | null>(null);

  if (comments.length === 0)
    return <p className="mt-4 text-[0.9375rem] text-ash">아직 댓글이 없습니다.</p>;

  return (
    <>
      <ul className="mt-5 border-t border-silver-soft">
        {comments.map((comment) => (
          <li key={comment.id} className="border-b border-silver-soft py-3">
            <div className="flex min-h-11 items-center justify-between gap-4 text-sm">
              <p className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
                <span className="font-medium wrap-anywhere">{comment.author_name}</span>
                {comment.by_author && (
                  <span className="border border-oxblood px-1.5 text-[0.8125rem] text-oxblood">
                    글쓴이
                  </span>
                )}
                <time dateTime={comment.created_at} className="text-ash">
                  {formatDate(comment.created_at)}
                </time>
              </p>
              {comment.mine && (
                <button
                  type="button"
                  onClick={() => setDeleting(comment)}
                  aria-label="내 댓글 삭제"
                  className="min-h-11 min-w-11 shrink-0 text-ash hover:text-oxblood"
                >
                  삭제
                </button>
              )}
            </div>
            <p className="pb-1 text-[15px] leading-7 wrap-anywhere whitespace-pre-wrap">
              {comment.content}
            </p>
          </li>
        ))}
      </ul>
      {deleting && (
        <ConfirmDelete
          title="댓글을 삭제할까요?"
          onClose={() => setDeleting(null)}
          remove={async () => {
            await requestDelete(`/api/comments/${deleting.id}`);
            router.refresh();
          }}
        >
          지운 댓글은 되돌릴 수 없습니다.
        </ConfirmDelete>
      )}
    </>
  );
}
