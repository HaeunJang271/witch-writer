"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatDate } from "@/lib/format";
import type { OwnPost } from "@/lib/types";
import { DeleteDialog } from "./DeleteDialog";
import { PostPreview } from "./PostPreview";

const titleStyle = "inline-flex min-h-11 items-center font-title text-xl leading-snug wrap-anywhere transition-colors hover:text-oxblood";

export function MyPosts({ posts }: { posts: OwnPost[] }) {
  const router = useRouter();
  const [opened, setOpened] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<OwnPost | null>(null);
  // 서버 목록을 다시 받기 전에도 지운 글은 바로 숨긴다.
  const [deleted, setDeleted] = useState<string[]>([]);
  const shown = posts.filter((post) => !deleted.includes(post.id));

  return (
    <>
      <p role="status" className="text-[0.9375rem] text-ash not-empty:mb-4">
        {deleted.length > 0 && "글을 삭제했습니다."}
      </p>
      {shown.length === 0 ? (
        <div className="border-y border-silver-soft py-14 text-center">
          <p className="font-title text-xl">아직 쓴 글이 없습니다.</p>
          <Link href="/write" className="btn btn-line mt-6">
            글 남기기
          </Link>
        </div>
      ) : (
        <ul className="border-t border-silver-soft">
          {shown.map((post) => {
            const isPublic = post.status === "approved";
            const open = opened === post.id;
            return (
              <li key={post.id} className="border-b border-silver-soft py-4 sm:py-5">
                <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                  <div className="min-w-0">
                    <h3>
                      {isPublic ? (
                        <Link href={`/posts/${post.id}`} className={titleStyle}>
                          {post.title}
                        </Link>
                      ) : (
                        // 대기 글은 공개 주소가 막혀 있어 이 자리에서 펼쳐 본다.
                        <button
                          type="button"
                          aria-expanded={open}
                          aria-controls={`post-${post.id}`}
                          onClick={() => setOpened(open ? null : post.id)}
                          className={`${titleStyle} gap-2 text-left`}
                        >
                          {post.title}
                          <ChevronDown
                            size={18}
                            strokeWidth={1.25}
                            aria-hidden="true"
                            className={`shrink-0 text-ash transition-transform ${open ? "rotate-180" : ""}`}
                          />
                        </button>
                      )}
                    </h3>
                    <p className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-ash">
                      <span
                        className={`border px-2 py-0.5 ${
                          isPublic ? "border-silver text-ink" : "border-oxblood text-oxblood"
                        }`}
                      >
                        {isPublic ? "공개 중" : "승인 대기"}
                      </span>
                      <span>{post.category}</span>
                      <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
                      {isPublic && <span>공감 {post.likes}</span>}
                    </p>
                  </div>
                  <div className="flex shrink-0 gap-2 max-md:*:flex-1">
                    <Link
                      href={`/posts/${post.id}/edit`}
                      aria-label={`${post.title} 수정`}
                      className="btn btn-line px-4 text-sm"
                    >
                      수정
                    </Link>
                    <button
                      type="button"
                      onClick={() => setDeleting(post)}
                      aria-label={`${post.title} 삭제`}
                      className="btn btn-line px-4 text-sm text-oxblood"
                    >
                      삭제
                    </button>
                  </div>
                </div>
                {!isPublic && (
                  <div id={`post-${post.id}`} hidden={!open}>
                    {open && <PostPreview post={post} />}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {deleting && (
        <DeleteDialog
          post={deleting}
          onClose={() => setDeleting(null)}
          onDeleted={() => {
            setDeleted((ids) => [...ids, deleting.id]);
            router.refresh();
          }}
        />
      )}
    </>
  );
}
