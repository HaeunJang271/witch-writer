"use client";

import Link from "next/link";
import { type FormEvent, useId, useState } from "react";
import { withNext } from "@/lib/safe-next";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { fieldProps, focusFirstError, FormField } from "./FormField";

type Errors = { email?: string; password?: string };

const MESSAGES: Record<string, string> = {
  invalid_credentials: "이메일이나 비밀번호가 맞지 않습니다.",
  email_not_confirmed: "이메일 확인이 끝나지 않았습니다. 메일함의 확인 링크를 눌러 주세요.",
  over_request_rate_limit: "시도 횟수가 많습니다. 잠시 후 다시 시도해 주세요.",
  user_banned: "이용이 제한된 계정입니다.",
};

export function LoginForm({ next }: { next: string }) {
  const formId = useId();
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const email = String(data.get("email")).trim();
    const password = String(data.get("password"));
    const found: Errors = {};
    if (!email) found.email = "이메일을 적어 주세요.";
    if (!password) found.password = "비밀번호를 적어 주세요.";
    setErrors(found);
    setMessage("");
    if (found.email || found.password) return focusFirstError(form, found);

    const supabase = getBrowserSupabase();
    if (!supabase) return setMessage("아직 데이터베이스가 연결되지 않았습니다.");
    setSending(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        setMessage(
          MESSAGES[error.code ?? ""] ?? "로그인하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        );
        setSending(false);
        return;
      }
      // 헤더와 미리 받아 둔 화면까지 로그인 상태로 새로 불러온다.
      window.location.assign(next);
    } catch {
      setMessage("서버에 연결하지 못했습니다. 다시 시도해 주세요.");
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate method="post" className="space-y-6 text-left">
      <FormField form={formId} name="email" label="이메일" error={errors.email}>
        <input {...fieldProps(formId, "email", errors.email)} type="email" autoComplete="email" />
      </FormField>
      <FormField form={formId} name="password" label="비밀번호" error={errors.password}>
        <input
          {...fieldProps(formId, "password", errors.password)}
          type="password"
          autoComplete="current-password"
        />
      </FormField>
      <div className="text-center">
        <p role="alert" className="font-medium text-oxblood not-empty:mb-5">
          {message}
        </p>
        <button type="submit" disabled={sending} className="btn btn-solid w-full sm:w-auto sm:px-12">
          {sending ? "로그인하는 중" : "로그인"}
        </button>
        <p className="mt-6 text-sm text-ash">
          <Link href="/forgot-password" className="link-inline">
            비밀번호를 잊었습니다
          </Link>
        </p>
        <p className="mt-5 text-sm text-ash">
          아직 계정이 없다면{" "}
          <Link
            href={withNext("/signup", next)}
            className="link-inline"
          >
            회원가입
          </Link>
        </p>
      </div>
    </form>
  );
}
