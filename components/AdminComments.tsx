"use client";

import { useEffect, useState } from "react";
import { AdminError, adminFetch, saveSecret } from "@/lib/admin-client";
import { formatDate } from "@/lib/format";
import type { AdminComment } from "@/lib/types";
import { BlockButton, type BlockTarget } from "./AdminBlocks";
import { ConfirmDelete } from "./DeleteDialog";

const PAGE = 50;
type Listing = { comments: AdminComment[]; hasMore: boolean };

/** 관리 화면의 댓글 탭: 최근 댓글을 보고 지운다. */
export function AdminComments({
  secret,
  blockedIds,
  notice,
  onBlock,
}: {
  secret: string;
  blockedIds: Set<string>;
  /** 차단하거나 푼 결과 */
  notice: string;
  onBlock: (target: BlockTarget) => void;
}) {
  const [limit, setLimit] = useState(PAGE);
  const [listing, setListing] = useState<Listing | null>(null);
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState<AdminComment | null>(null);

  useEffect(() => {
    let current = true;
    adminFetch<Listing>(secret, { path: "/comments", query: `?limit=${limit}` })
      .then((result) => current && setListing(result))
      .catch((cause) => {
        if (!current) return;
        if (cause instanceof AdminError && cause.status === 401) saveSecret(null);
        setMessage(cause instanceof AdminError ? cause.message : "처리하지 못했습니다.");
      });
    return () => {
      current = false;
    };
  }, [secret, limit]);

  return (
    <>
      <p role="status" className="min-h-14 py-3.5 text-[0.9375rem] text-ash">
        {notice || message || (listing ? "" : "댓글을 불러오는 중입니다.")}
      </p>
      {listing?.comments.length === 0 && (
        <p className="border-y border-silver-soft py-16 text-center font-title text-xl">
          댓글이 없습니다.
        </p>
      )}
      {listing && listing.comments.length > 0 && (
        <ul className="border-t border-silver-soft">
          {listing.comments.map((comment) => (
            <li
              key={comment.id}
              className="flex flex-col gap-3 border-b border-silver-soft py-4 sm:flex-row sm:items-start sm:justify-between sm:gap-4"
            >
              <div className="min-w-0">
                <p className="text-[15px] leading-7 wrap-anywhere whitespace-pre-wrap">
                  {comment.content}
                </p>
                <p className="mt-1.5 flex flex-wrap gap-x-4 text-sm text-ash">
                  <span className="text-ink">{comment.author_name}</span>
                  {comment.author_id && blockedIds.has(comment.author_id) && (
                    <span className="text-oxblood">차단한 회원</span>
                  )}
                  <time dateTime={comment.created_at}>{formatDate(comment.created_at)}</time>
                  <span className="wrap-anywhere">{comment.posts?.title}</span>
                </p>
              </div>
              <div className="flex shrink-0 gap-2 max-sm:*:flex-1">
                <BlockButton
                  authorId={comment.author_id}
                  name={comment.author_name}
                  blockedIds={blockedIds}
                  onBlock={onBlock}
                  className="btn btn-line px-4 text-sm"
                />
                <button
                  type="button"
                  onClick={() => setDeleting(comment)}
                  className="btn btn-line px-4 text-sm text-oxblood"
                >
                  삭제
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {listing?.hasMore && (
        <div className="mt-8 text-center">
          <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="btn btn-line">
            댓글 더 보기
          </button>
        </div>
      )}
      {deleting && (
        <ConfirmDelete
          title="댓글을 삭제할까요?"
          onClose={() => setDeleting(null)}
          remove={async () => {
            await adminFetch(secret, {
              path: "/comments",
              method: "DELETE",
              body: { id: deleting.id },
            });
            setListing(
              (old) =>
                old && { ...old, comments: old.comments.filter((c) => c.id !== deleting.id) },
            );
            setMessage("댓글을 삭제했습니다.");
          }}
        >
          {deleting.author_name}의 댓글을 지웁니다. 되돌릴 수 없습니다.
        </ConfirmDelete>
      )}
    </>
  );
}
