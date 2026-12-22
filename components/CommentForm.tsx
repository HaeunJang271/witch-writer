"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { LIMITS } from "@/lib/constants";
import { validateComment } from "@/lib/validation";
import { fieldProps, focusFirstError, FormField } from "./FormField";

export function CommentForm({ postId, nickname }: { postId: string; nickname?: string }) {
  const router = useRouter();
  const formId = useId();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const checked = validateComment(new FormData(form).get("content"));
    setMessage("");
    setError(checked.ok ? "" : checked.error);
    if (!checked.ok) return focusFirstError(form, { content: checked.error });

    setSending(true);
    try {
      const response = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: checked.value }),
      });
      if (!response.ok) {
        const result = await response.json().catch(() => null);
        return setError(
          response.status === 401
            ? "로그인이 풀렸습니다. 새 탭에서 로그인한 뒤 다시 눌러 주세요. 쓴 댓글은 그대로 있습니다."
            : (result?.error ?? "댓글을 남기지 못했습니다. 다시 시도해 주세요."),
        );
      }
      form.reset();
      setMessage("댓글을 남겼습니다.");
      router.refresh();
    } catch {
      setError("서버에 연결하지 못했습니다. 쓴 댓글은 그대로 있으니 다시 시도해 주세요.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-7">
      <FormField
        form={formId}
        name="content"
        label="댓글 쓰기"
        hint={nickname && `‘${nickname}’ 이름으로 바로 공개됩니다.`}
        error={error}
      >
        <textarea
          {...fieldProps(formId, "content", error, Boolean(nickname))}
          rows={3}
          maxLength={LIMITS.comment}
          className="field resize-y leading-7"
        />
      </FormField>
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" disabled={sending} className="btn btn-solid w-full sm:w-auto">
          {sending ? "남기는 중" : "댓글 남기기"}
        </button>
        <p role="status" className="text-[0.9375rem] text-ash">
          {message}
        </p>
      </div>
    </form>
  );
}
