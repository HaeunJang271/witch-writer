"use client";

import { useState } from "react";
import { ModalCard } from "./Modal";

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
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function remove() {
    setError("");
    setSending(true);
    try {
      const response = await fetch(`/api/posts/${post.id}`, { method: "DELETE" });
      if (!response.ok) return setError((await response.json()).error);
      onClose();
      onDeleted();
    } catch {
      setError("서버에 연결하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSending(false);
    }
  }

  return (
    <ModalCard title="글을 삭제할까요?" onClose={onClose}>
      <p className="mt-3 text-[0.9375rem] text-ash">
        ‘{post.title}’ 글과 첨부 이미지를 지웁니다. 되돌릴 수 없습니다.
      </p>
      <p role="alert" className="text-sm font-medium text-oxblood not-empty:mt-4">
        {error}
      </p>
      <div className="mt-7 grid grid-cols-2 gap-3">
        <button type="button" onClick={onClose} className="btn btn-line px-3">
          취소
        </button>
        <button
          type="button"
          onClick={remove}
          disabled={sending}
          className="btn border-oxblood bg-oxblood px-3 text-alabaster hover:bg-ink"
        >
          {sending ? "삭제하는 중" : "삭제"}
        </button>
      </div>
    </ModalCard>
  );
}
