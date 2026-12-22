"use client";

import { type ReactNode, useState } from "react";
import { ModalCard } from "./Modal";

/** 삭제 API를 부른다. 실패하면 화면에 보여 줄 문구로 던진다. */
export async function requestDelete(path: string) {
  let response: Response;
  try {
    response = await fetch(path, { method: "DELETE" });
  } catch {
    throw new Error("서버에 연결하지 못했습니다. 다시 시도해 주세요.");
  }
  if (response.ok) return;
  const result = await response.json().catch(() => null);
  throw new Error(result?.error ?? "삭제하지 못했습니다. 다시 시도해 주세요.");
}

/** 삭제·차단 확인 모달. action은 버튼 이름이고, remove가 던진 오류 문구를 그대로 보여 준다. */
export function ConfirmDelete({
  title,
  action = "삭제",
  children,
  remove,
  onClose,
}: {
  title: string;
  action?: string;
  children: ReactNode;
  remove: () => Promise<void>;
  onClose: () => void;
}) {
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function run() {
    setError("");
    setSending(true);
    try {
      await remove();
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : `${action}하지 못했습니다.`);
      setSending(false);
    }
  }

  return (
    <ModalCard title={title} onClose={onClose}>
      <p className="mt-3 text-[0.9375rem] text-ash">{children}</p>
      <p role="alert" className="text-sm font-medium text-oxblood not-empty:mt-4">
        {error}
      </p>
      <div className="mt-7 grid grid-cols-2 gap-3">
        <button type="button" onClick={onClose} className="btn btn-line px-3">
          취소
        </button>
        <button
          type="button"
          onClick={run}
          disabled={sending}
          className="btn border-oxblood bg-oxblood px-3 text-alabaster hover:bg-ink"
        >
          {sending ? `${action}하는 중` : action}
        </button>
      </div>
    </ModalCard>
  );
}

/** 내 글 삭제 확인 */
export function DeleteDialog({
  post,
  onClose,
  onDeleted,
}: {
  post: { id: string; title: string };
  onClose: () => void;
  onDeleted: () => void;
}) {
  return (
    <ConfirmDelete
      title="글을 삭제할까요?"
      onClose={onClose}
      remove={async () => {
        await requestDelete(`/api/posts/${post.id}`);
        onDeleted();
      }}
    >
      ‘{post.title}’ 글과 첨부 이미지, 댓글을 지웁니다. 되돌릴 수 없습니다.
    </ConfirmDelete>
  );
}
