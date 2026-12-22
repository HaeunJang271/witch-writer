"use client";

import { Heart, Link2, PenLine, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { DeleteDialog } from "./DeleteDialog";

const STORAGE_KEY = "grimoire:liked";
const CHANGED = "grimoire:liked-changed";

// 저장소를 못 쓰는 환경(시크릿 모드 등)에서도 이번 방문 동안은 기억한다.
const likedHere = new Set<string>();

function readLiked(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function rememberLiked(id: string) {
  likedHere.add(id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...new Set([...readLiked(), id])]));
  } catch {
    // likedHere에 이미 남겨 두었다.
  }
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(notify: () => void) {
  window.addEventListener(CHANGED, notify);
  window.addEventListener("storage", notify);
  return () => {
    window.removeEventListener(CHANGED, notify);
    window.removeEventListener("storage", notify);
  };
}

/** mine: 로그인한 사람이 쓴 글일 때만 수정·삭제를 보여 준다. 권한은 API가 다시 확인한다. */
export function PostActions({
  id,
  title,
  likes,
  mine,
}: {
  id: string;
  title: string;
  likes: number;
  mine: boolean;
}) {
  const router = useRouter();
  const liked = useSyncExternalStore(
    subscribe,
    () => likedHere.has(id) || readLiked().includes(id),
    () => false,
  );
  const [updatedLikes, setUpdatedLikes] = useState<number | null>(null);
  const [liking, setLiking] = useState(false);
  const [message, setMessage] = useState("");
  const [deleting, setDeleting] = useState(false);
  const count = Math.max(likes, updatedLikes ?? 0);

  async function like() {
    setLiking(true);
    setMessage("");
    try {
      const response = await fetch(`/api/posts/${id}/like`, { method: "POST" });
      const result = await response.json();
      if (!response.ok) return setMessage(result.error);
      setUpdatedLikes(result.likes);
      rememberLiked(id);
    } catch {
      setMessage("서버에 연결하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setLiking(false);
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(`${location.origin}/posts/${id}`);
      setMessage("링크를 복사했습니다.");
    } catch {
      setMessage("복사하지 못했습니다. 주소창의 주소를 복사해 주세요.");
    }
  }

  return (
    <div className="text-center">
      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={like}
          disabled={liked || liking}
          className={`btn max-sm:px-4 ${liked ? "border-oxblood text-oxblood disabled:opacity-100" : "btn-solid"}`}
        >
          <Heart
            size={17}
            strokeWidth={1.25}
            fill={liked ? "currentColor" : "none"}
            aria-hidden="true"
          />
          {liked ? "공감했습니다" : "공감"}
          <span className="tabular-nums">{count}</span>
        </button>
        <button type="button" onClick={copy} className="btn btn-line max-sm:px-4">
          <Link2 size={17} strokeWidth={1.25} aria-hidden="true" />
          링크 복사
        </button>
        {mine && (
          <>
            <Link href={`/posts/${id}/edit`} className="btn btn-line max-sm:px-4">
              <PenLine size={16} strokeWidth={1.25} aria-hidden="true" />
              수정
            </Link>
            <button type="button" onClick={() => setDeleting(true)} className="btn btn-line max-sm:px-4">
              <Trash2 size={16} strokeWidth={1.25} aria-hidden="true" />
              삭제
            </button>
          </>
        )}
      </div>
      <p role="status" className="mt-4 min-h-7 text-[0.9375rem] text-ash">
        {message}
      </p>
      {deleting && (
        <DeleteDialog
          post={{ id, title }}
          onClose={() => setDeleting(false)}
          onDeleted={() => router.replace("/")}
        />
      )}
    </div>
  );
}
