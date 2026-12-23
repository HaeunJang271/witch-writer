"use client";

import { ChevronDown, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminError, adminFetch, saveSecret } from "@/lib/admin-client";
import { formatDate } from "@/lib/format";
import type { AdminPost, BlockedUser, PostStatus } from "@/lib/types";
import { AdminBlocks, BlockButton, BlockDialog, type BlockTarget } from "./AdminBlocks";
import { AdminBoardList } from "./AdminBoardList";
import { AdminComments } from "./AdminComments";
import { AdminGate } from "./AdminGate";
import { ModalCard } from "./Modal";
import { PostPreview } from "./PostPreview";
import { PushToggle } from "./PushToggle";

const PAGE = 50;

const TABS: { status: PostStatus; label: string; empty: string }[] = [
  { status: "approved", label: "공개 중", empty: "공개 중인 글이 없습니다." },
  { status: "pending", label: "숨김", empty: "숨긴 글이 없습니다." },
];

type Listing = { status: PostStatus; posts: AdminPost[]; hasMore: boolean };
type ListResponse = Omit<Listing, "status"> & { pendingCount: number };

export function AdminBoard() {
  return <AdminGate>{(secret) => <Board secret={secret} />}</AdminGate>;
}

function Board({ secret }: { secret: string }) {
  const [status, setStatus] = useState<PostStatus>("approved");
  const [view, setView] = useState<"posts" | "comments" | "blocks" | "boards">("posts");
  const [limit, setLimit] = useState(PAGE);
  const [reload, setReload] = useState(0);
  const [listing, setListing] = useState<Listing | null>(null);
  const [pendingCount, setPendingCount] = useState<number | null>(null);
  const [opened, setOpened] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminPost | null>(null);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUser[] | null>(null);
  const [blockReload, setBlockReload] = useState(0);
  const [blockError, setBlockError] = useState("");
  const [blocking, setBlocking] = useState<BlockTarget | null>(null);
  const blockedIds = new Set(blockedUsers?.map((user) => user.id));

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

  useEffect(() => {
    let current = true;
    adminFetch<{ users: BlockedUser[] }>(secret, { path: "/users" })
      .then(({ users }) => {
        if (!current) return;
        setBlockedUsers(users);
        setBlockError("");
      })
      .catch((cause) => {
        if (!current) return;
        if (cause instanceof AdminError && cause.status === 401) saveSecret(null);
        setBlockError(cause instanceof AdminError ? cause.message : "처리하지 못했습니다.");
      });
    return () => {
      current = false;
    };
  }, [secret, blockReload]);

  async function act(post: AdminPost, done: string, request: { method: string; body: object }) {
    setBusy(post.id);
    setMessage("");
    try {
      await adminFetch(secret, request);
      setListing((old) => old && { ...old, posts: old.posts.filter((p) => p.id !== post.id) });
      // 글을 숨기면 숨긴 글 수가 늘고, 숨긴 글을 공개·삭제하면 줄어든다.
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

  async function togglePin(post: AdminPost) {
    const pinned = !post.pinned_at;
    setBusy(post.id);
    setMessage("");
    try {
      await adminFetch(secret, { path: "/pins", method: "PATCH", body: { id: post.id, pinned } });
      setMessage(
        pinned
          ? `‘${post.title}’ 글을 ‘${post.category}’ 게시판에 고정했습니다.`
          : `‘${post.title}’ 글의 고정을 풀었습니다.`,
      );
      setReload((n) => n + 1);
    } catch (cause) {
      report(cause);
    } finally {
      setBusy(null);
    }
  }

  const setPostStatus = (post: AdminPost, next: PostStatus) =>
    act(post, next === "approved" ? "글을 공개했습니다." : "글을 숨겼습니다.", {
      method: "PATCH",
      // 공개할 때만 보던 내용과 같은지 확인한다. 숨기는 일은 작성자가 고쳤어도 막지 않는다.
      body: {
        id: post.id,
        status: next,
        ...(next === "approved" && { edited_at: post.edited_at }),
      },
    });

  const tab = TABS.find((t) => t.status === status)!;
  const shown = view === "posts" && listing?.status === status ? listing : null;
  const tabStyle = (active: boolean) =>
    `min-h-11 min-w-11 text-[0.9375rem] transition-colors ${
      active
        ? "text-oxblood underline decoration-brass underline-offset-8"
        : "text-ash hover:text-ink"
    }`;
  const button = "btn min-h-11 px-4 text-sm max-md:px-2";

  return (
    <>
      <PushToggle secret={secret} />
      <div className="flex flex-wrap items-center justify-between gap-x-3 border-y border-silver py-1.5">
        <div role="group" aria-label="관리할 내용" className="flex gap-2 sm:gap-6">
          {TABS.map(({ status: value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={view === "posts" && value === status}
              onClick={() => {
                setView("posts");
                setStatus(value);
                setLimit(PAGE);
                setMessage("");
                setOpened(null);
                setReload((n) => n + 1);
              }}
              className={tabStyle(view === "posts" && value === status)}
            >
              {label}
              {value === "pending" && pendingCount !== null && (
                <span className="ml-1.5 tabular-nums">{pendingCount}</span>
              )}
            </button>
          ))}
          <button
            type="button"
            aria-pressed={view === "comments"}
            onClick={() => {
              setView("comments");
              setMessage("");
            }}
            className={tabStyle(view === "comments")}
          >
            댓글
          </button>
          <button
            type="button"
            aria-pressed={view === "blocks"}
            onClick={() => {
              setView("blocks");
              setMessage("");
              setBlockReload((n) => n + 1);
            }}
            className={tabStyle(view === "blocks")}
          >
            차단
          </button>
          <button
            type="button"
            aria-pressed={view === "boards"}
            onClick={() => {
              setView("boards");
              setMessage("");
            }}
            className={tabStyle(view === "boards")}
          >
            게시판
          </button>
        </div>
        <button
          type="button"
          onClick={() => saveSecret(null)}
          className="min-h-11 min-w-11 text-sm text-ash hover:text-oxblood"
        >
          나가기
        </button>
      </div>

      {view === "comments" && (
        <AdminComments
          secret={secret}
          blockedIds={blockedIds}
          notice={message}
          onBlock={setBlocking}
        />
      )}
      {view === "blocks" && (
        <AdminBlocks
          users={blockedUsers}
          message={blockError || message}
          onSelect={setBlocking}
        />
      )}
      {view === "boards" && <AdminBoardList secret={secret} />}
      {view === "posts" && (
        <p role="status" className="min-h-14 py-3.5 text-[0.9375rem] text-ash">
          {message || (shown ? "" : "글을 불러오는 중입니다.")}
        </p>
      )}

      {shown && shown.posts.length === 0 && !shown.hasMore && (
        <p className="border-y border-silver-soft py-16 text-center font-title text-xl">
          {tab.empty}
        </p>
      )}

      {shown && shown.posts.length > 0 && (
        <ul className="border-t border-silver-soft">
          {shown.posts.map((post) => (
            <li key={post.id} className="border-b border-silver-soft py-4 sm:py-5">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="min-w-0">
                  <h2 className="font-title text-xl leading-snug">
                    <button
                      type="button"
                      aria-expanded={opened === post.id}
                      aria-controls={`post-${post.id}`}
                      onClick={() => setOpened(opened === post.id ? null : post.id)}
                      className="inline-flex min-h-11 items-center gap-2 text-left wrap-anywhere transition-colors hover:text-oxblood"
                    >
                      {post.title}
                      <ChevronDown
                        size={18}
                        strokeWidth={1.25}
                        aria-hidden="true"
                        className={`shrink-0 text-ash transition-transform ${
                          opened === post.id ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                  </h2>
                  <p className="mt-1.5 flex flex-wrap gap-x-4 text-sm text-ash">
                    <span className="text-ink">{post.author_name}</span>
                    {post.author_id && blockedIds.has(post.author_id) && (
                      <span className="text-oxblood">차단한 회원</span>
                    )}
                    {post.pinned_at && <span className="text-oxblood">고정됨</span>}
                    <span>{post.category}</span>
                    <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
                    {post.image_urls && post.image_urls.length > 0 && (
                      <span>이미지 {post.image_urls.length}장</span>
                    )}
                    {post.edited_at && <span>작성자가 고침</span>}
                  </p>
                </div>
                <div className="flex shrink-0 flex-wrap gap-2 max-md:*:flex-auto">
                  {/* 숨긴 글은 공개 주소가 막혀 있다. 제목을 눌러 이 자리에서 본다. */}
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
                  {status === "approved" && (
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => togglePin(post)}
                      className={`${button} btn-line`}
                    >
                      {post.pinned_at ? "고정 해제" : "고정"}
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy !== null}
                    onClick={() =>
                      setPostStatus(post, status === "pending" ? "approved" : "pending")
                    }
                    className={`${button} ${status === "pending" ? "btn-solid" : "btn-line"}`}
                  >
                    {status === "pending" ? "공개" : "숨김"}
                  </button>
                  <BlockButton
                    authorId={post.author_id}
                    name={post.author_name}
                    blockedIds={blockedIds}
                    disabled={busy !== null}
                    onBlock={setBlocking}
                    className={`${button} btn-line`}
                  />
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

      {blocking && (
        <BlockDialog
          secret={secret}
          target={blocking}
          onClose={() => setBlocking(null)}
          onDone={() => {
            setMessage(
              `‘${blocking.name}’ 회원${blocking.blocked ? "의 차단을 해제했습니다." : "을 차단했습니다."}`,
            );
            setBlockReload((n) => n + 1);
          }}
        />
      )}

      {deleting && (
        <ModalCard title="글을 삭제할까요?" onClose={() => setDeleting(null)}>
          <p className="mt-3 text-[0.9375rem] text-ash">
            ‘{deleting.title}’ 글과 첨부 이미지, 댓글을 지웁니다. 되돌릴 수 없습니다.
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
