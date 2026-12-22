"use client";

import { type FormEvent, type ReactNode, useState } from "react";
import { AdminError, adminFetch, saveSecret, useSecret } from "@/lib/admin-client";

/** 비밀값이 확인된 뒤에만 내용을 보여 준다. */
export function AdminGate({ children }: { children: (secret: string) => ReactNode }) {
  const secret = useSecret();
  const [error, setError] = useState("");
  const [checking, setChecking] = useState(false);

  if (secret === undefined) return <div className="min-h-72" />;
  if (secret) return children(secret);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const given = String(new FormData(event.currentTarget).get("secret")).trim();
    if (!given) return setError("비밀값을 적어 주세요.");
    setError("");
    setChecking(true);
    try {
      await adminFetch(given, { query: "?limit=1" });
      saveSecret(given);
    } catch (cause) {
      setError(cause instanceof AdminError ? cause.message : "확인하지 못했습니다.");
    } finally {
      setChecking(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mx-auto max-w-sm">
      <label htmlFor="secret" className="mb-2 block text-[0.9375rem] font-medium">
        관리자 비밀값
      </label>
      <input
        id="secret"
        name="secret"
        type="password"
        autoComplete="off"
        aria-invalid={error ? true : undefined}
        aria-describedby="secret-note"
        className="field"
      />
      <p id="secret-note" className="mt-1.5 text-sm text-ash">
        서버의 ADMIN_SECRET 값입니다. 이 탭을 닫으면 지워집니다.
      </p>
      <p role="alert" className="mt-3 font-medium text-oxblood">
        {error}
      </p>
      <button type="submit" disabled={checking} className="btn btn-solid mt-4 w-full">
        {checking ? "확인하는 중" : "들어가기"}
      </button>
    </form>
  );
}
