"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { isPin } from "@/lib/validation";
import { ModalCard } from "./Modal";

export function DeleteDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pin = new FormData(event.currentTarget).get("pin");
    if (!isPin(pin)) return setError("숫자 4자리를 적어 주세요.");

    setError("");
    setSending(true);
    try {
      const response = await fetch(`/api/posts/${id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      if (!response.ok) return setError((await response.json()).error);
      onClose();
      router.replace("/");
    } catch {
      setError("서버에 연결하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSending(false);
    }
  }

  return (
    <ModalCard title="글을 삭제할까요?" onClose={onClose}>
      <form onSubmit={submit} noValidate>
        <p id="delete-help" className="mt-3 text-[0.9375rem] text-ash">
          글을 쓸 때 정한 숫자 4자리를 적어 주세요. 삭제한 글은 되돌릴 수 없습니다.
        </p>
        <input
          name="pin"
          type="password"
          inputMode="numeric"
          maxLength={4}
          autoComplete="off"
          autoFocus
          aria-label="삭제용 PIN"
          aria-describedby="delete-help delete-error"
          aria-invalid={error ? true : undefined}
          className="field mx-auto mt-6 block max-w-40 text-center tracking-[0.4em]"
        />
        <p id="delete-error" role="alert" className="mt-2 min-h-6 text-sm font-medium text-oxblood">
          {error}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="btn btn-line px-3">
            취소
          </button>
          <button
            type="submit"
            disabled={sending}
            className="btn border-oxblood bg-oxblood px-3 text-alabaster hover:bg-ink"
          >
            {sending ? "삭제하는 중" : "삭제"}
          </button>
        </div>
      </form>
    </ModalCard>
  );
}
