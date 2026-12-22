"use client";

import Link from "next/link";
import { type FormEvent, useEffect, useState } from "react";
import type { ManagedPost } from "@/lib/types";
import { isPin } from "@/lib/validation";
import { DeleteDialog } from "./DeleteDialog";
import { WriteForm } from "./WriteForm";

type Opened = { post: ManagedPost; pin: string };

/** 작성자가 PIN으로 자기 글을 확인하고 고치거나 지우는 화면 */
export function ManagePost({ id }: { id: string }) {
  const [opened, setOpened] = useState<Opened | null>(null);
  const [saved, setSaved] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  // 떠난 화면이 보존되어도 PIN과 비공개 글이 남지 않게 한다.
  useEffect(
    () => () => {
      setOpened(null);
      setSaved(false);
      setDeleting(false);
    },
    [],
  );

  async function open(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const pin = new FormData(event.currentTarget).get("pin");
    if (!isPin(pin)) return setError("숫자 4자리를 적어 주세요.");
    setError("");
    setChecking(true);
    try {
      const response = await fetch(`/api/posts/${id}/manage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin }),
      });
      const result = await response.json();
      if (!response.ok) return setError(result.error);
      setSaved(false);
      setOpened({ post: result.post, pin });
    } catch {
      setError("서버에 연결하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setChecking(false);
    }
  }

  if (!opened)
    return (
      <form onSubmit={open} noValidate className="text-center">
        <p id="pin-help" className="text-ash">
          글을 쓸 때 정한 숫자 4자리를 적으면 글을 확인하고 고치거나 지울 수 있습니다.
        </p>
        <input
          name="pin"
          type="password"
          inputMode="numeric"
          maxLength={4}
          autoComplete="off"
          aria-label="글 PIN"
          aria-describedby="pin-help pin-error"
          aria-invalid={error ? true : undefined}
          className="field mx-auto mt-7 block max-w-40 text-center tracking-[0.4em]"
        />
        <p id="pin-error" role="alert" className="mt-2 min-h-6 text-sm font-medium text-oxblood">
          {error}
        </p>
        <button type="submit" disabled={checking} className="btn btn-solid mt-3 px-12">
          {checking ? "확인하는 중" : "글 열기"}
        </button>
      </form>
    );

  const { post, pin } = opened;
  const isPublic = post.status === "approved";

  return (
    <>
      <div className="mb-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-y border-silver py-3">
        <p role="status" className="text-[0.9375rem]">
          {saved
            ? "고친 글을 접수했습니다. 운영자 확인을 거쳐 공개됩니다."
            : isPublic
              ? "공개 중인 글입니다."
              : "운영자 확인을 기다리는 글입니다."}
        </p>
        <div className="flex gap-2">
          {isPublic && (
            <Link href={`/posts/${post.id}`} className="btn btn-line px-4 text-sm">
              글 보기
            </Link>
          )}
          <button
            type="button"
            onClick={() => setDeleting(true)}
            className="btn btn-line px-4 text-sm text-oxblood"
          >
            글 삭제
          </button>
        </div>
      </div>

      <WriteForm
        editing={{
          post,
          pin,
          onSaved: (next) => {
            setOpened({ post: next, pin });
            setSaved(true);
            window.scrollTo({ top: 0 });
          },
        }}
      />

      {deleting && <DeleteDialog id={post.id} onClose={() => setDeleting(false)} />}
    </>
  );
}
