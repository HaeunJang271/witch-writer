"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminError, adminFetch, saveSecret } from "@/lib/admin-client";
import { formatDate } from "@/lib/format";
import type { AdminPost, PostStatus } from "@/lib/types";
import { AdminGate } from "./AdminGate";
import { ModalCard } from "./Modal";
import { PostImages } from "./PostImages";
import { PushToggle } from "./PushToggle";

const PAGE = 50;

const TABS: { status: PostStatus; label: string; empty: string }[] = [
  { status: "pending", label: "승인 대기", empty: "승인을 기다리는 글이 없습니다." },
  { status: "approved", label: "공개 중", empty: "공개 중인 글이 없습니다." },
];

type Listing = { status: PostStatus; posts: AdminPost[]; hasMore: boolean };
type ListResponse = Omit<Listing, "status"> & { pendingCount: number };

export function AdminBoard() {
  return <AdminGate>{(secret) => <Board secret={secret} />}</AdminGate>;
}

function Board({ secret }: { secret: string }) {
  const [status, setStatus] = useState<PostStatus>("pending");
  const [limit, setLimit] = useState(PAGE);
  const [reload, setReload] = useState(0);
  const [listing, setListing] = useState<Listing | null>(null);
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminPost | null>(null);

  const report = (cause: unknown) => {
    if (cause instanceof AdminError && cause.status === 401) saveSecret(null);
    setMessage(cause instanceof AdminError ? cause.message : "처리하지 못했습니다.");
  };

  useEffect(() => {
    let current = true;
    adminFetch<ListResponse>(secret, { query: `?status=${status}&limit=${limit}` })
      .then(({ pendingCount, ...result }) => {
        if (!current) return;
        setListing({ status, ...result });
        setPendingCount(pendingCount);
      })
      .catch((cause) => current && report(cause));
    return () => {
      current = false;
    };
  }, [secret, status, limit, reload]);

  async function act(post: AdminPost, done: string, request: { method: string; body: object }) {
    setBusy(post.id);
    setMessage("");
    try {
      await adminFetch(secret, request);
      setListing((old) => old && { ...old, posts: old.posts.filter((p) => p.id !== post.id) });
      // 숨기면 대기 건수가 늘고, 대기 글을 승인·삭제하면 줄어든다.
      const change = status === "pending" ? -1 : request.method === "PATCH" ? 1 : 0;
      setPendingCount((n) => (n === null ? n : Math.max(0, n + change)));
      setMessage(`‘${post.title}’ ${done}`);
      setReload((n) => n + 1); // 화면을 먼저 고친 뒤 서버 값으로 맞춘다.
    } catch (cause) {
      report(cause);
      // 그사이 작성자가 고친 글이면 바뀐 내용을 다시 불러온다.
      if (cause instanceof AdminError && cause.status === 409) setReload((n) => n + 1);
    } finally {
      setBusy(null);
      setDeleting(null);
    }
  }

  const setPostStatus = (post: AdminPost, next: PostStatus) =>
    act(post, next === "approved" ? "글을 공개했습니다." : "글을 숨겼습니다.", {
      method: "PATCH",
      body: { id: post.id, status: next, edited_at: post.edited_at },
    });

  const tab = TABS.find((t) => t.status === status)!;
  const shown = listing?.status === status ? listing : null;
  const button = "btn min-h-11 px-4 text-sm";

  return (
    <>
      <PushToggle secret={secret} />
      <div className="flex flex-wrap items-center justify-between gap-x-6 border-y border-silver py-1.5">
        <div role="group" aria-label="글 상태" className="flex gap-6">
          {TABS.map(({ status: value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={value === status}
              onClick={() => {
                setStatus(value);
                setLimit(PAGE);
                setMessage("");
                setOpened(null);
                setReload((n) => n + 1);
              }}
              className={`min-h-11 text-[0.9375rem] transition-colors ${
                value === status
                  ? "text-oxblood underline decoration-brass underline-offset-8"
                  : "text-ash hover:text-ink"
              }`}
            >
              {label}
              {value === "pending" && pendingCount !== null && (
                <span className="ml-1.5 tabular-nums">{pendingCount}</span>
              )}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => saveSecret(null)}
          className="min-h-11 text-sm text-ash hover:text-oxblood"
        >
          나가기
        </button>
      </div>

      <p role="status" className="min-h-14 py-3.5 text-[0.9375rem] text-ash">
        {message || (shown ? "" : "글을 불러오는 중입니다.")}
      </p>

      {shown && shown.posts.length === 0 && !shown.hasMore && (
        <p className="border-y border-silver-soft py-16 text-center font-title text-xl">
          {tab.empty}
        </p>
      )}

      {shown && shown.posts.length > 0 && (
        <ul className="border-t border-silver-soft">
          {shown.posts.map((post) => (
            <li key={post.id} className="border-b border-silver-soft py-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <h2 className="font-title text-xl leading-snug">
                    <button
                      type="button"
                      aria-expanded={opened === post.id}
                      aria-controls={`post-${post.id}`}
                      onClick={() => setOpened(opened === post.id ? null : post.id)}
                      className="inline-flex items-start gap-2 text-left transition-colors hover:text-oxblood"
                    >
                      {post.title}
                      <ChevronDown
                        size={18}
                        strokeWidth={1.25}
                        aria-hidden="true"
                        className={`mt-1.5 shrink-0 text-ash transition-transform ${
                          opened === post.id ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </h2>
                  <p className="mt-1.5 flex flex-wrap gap-x-4 text-sm text-ash">
                    <span className="text-ink">{post.author_name}</span>
                    <span>{post.category}</span>
                    <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
                    {post.image_urls && post.image_urls.length > 0 && (
                      <span>이미지 {post.image_urls.length}장</span>
                    )}
                    {post.edited_at && <span>작성자가 고침</span>}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2">
                  {/* 대기 글은 공개 주소가 막혀 있다. 제목을 눌러 이 자리에서 본다. */}
                  {status === "approved" && (
                    <a
                      href={`/posts/${post.id}`}
                      target="_blank"
                      rel="noopener"
                      className={`${button} btn-line`}
                    >
                      미리보기
                      <ExternalLink size={14} strokeWidth={1.25} aria-label="새 창에서 열림" />
                    </a>
                  )}
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() =>
                      setPostStatus(post, status === "pending" ? "approved" : "pending")
                    }
                    className={`${button} ${status === "pending" ? "btn-solid" : "btn-line"}`}
                  >
                    {status === "pending" ? "승인" : "숨김"}
                  </button>
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() => setDeleting(post)}
                    className={`${button} btn-line text-oxblood`}
                  >
                    삭제
                  </button>
                </div>
              </div>
              <div id={`post-${post.id}`} hidden={opened !== post.id}>
                {opened === post.id && <PostPreview post={post} />}
              </div>
            </li>
          ))}
        </ul>
      )}

      {shown?.hasMore && (
        <div className="mt-8 text-center">
          <button type="button" onClick={() => setLimit((n) => n + PAGE)} className="btn btn-line">
            글 더 보기
          </button>
        </div>
      )}

      {deleting && (
        <ModalCard title="글을 삭제할까요?" onClose={() => setDeleting(null)}>
          <p className="mt-3 text-[0.9375rem] text-ash">
            ‘{deleting.title}’ 글과 첨부 이미지를 지웁니다. 되돌릴 수 없습니다.
          </p>
          <div className="mt-7 grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setDeleting(null)} className="btn btn-line px-3">
              취소
            </button>
            <button
              type="button"
              disabled={busy !== null}
              onClick={() =>
                act(deleting, "글을 삭제했습니다.", { method: "DELETE", body: { id: deleting.id } })
              }
              className="btn border-oxblood bg-oxblood px-3 text-alabaster hover:bg-ink"
            >
              {busy ? "삭제하는 중" : "삭제"}
            </button>
          </div>
        </ModalCard>
      )}
    </>
  );
}

/** 검수용 미리보기: 본문 전체, 작성자 링크, 태그, 첨부 이미지 */
function PostPreview({ post }: { post: AdminPost }) {
  return (
    <div className="mt-5 border border-silver bg-paper px-5 py-7 sm:px-10 sm:py-9">
      <div className="mx-auto max-w-2xl">
        <p className="leading-[2] whitespace-pre-wrap">{post.content}</p>
        <PostImages urls={post.image_urls ?? []} title={post.title} />
        {(post.author_link || (post.tags && post.tags.length > 0)) && (
          <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 border-t border-silver-soft pt-5 text-sm">
            {post.author_link && (
              <>
                <dt className="text-ash">링크</dt>
                <dd>
                  <a
                    href={post.author_link}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="underline decoration-brass underline-offset-4"
                  >
                    {post.author_link}
                  </a>
                </dd>
              </>
            )}
            {post.tags && post.tags.length > 0 && (
              <>
                <dt className="text-ash">태그</dt>
                <dd>{post.tags.join(", ")}</dd>
              </>
            )}
          </dl>
        )}
      </div>
    </div>
  );
}
