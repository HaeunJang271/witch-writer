"use client";

import Link from "next/link";
import { type FormEvent, useId, useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { isEmail } from "@/lib/validation";
import { fieldProps, focusFirstError, FormField } from "./FormField";

const MESSAGES: Record<string, string> = {
  over_email_send_rate_limit: "메일을 너무 자주 보냈습니다. 잠시 후 다시 시도해 주세요.",
  over_request_rate_limit: "시도 횟수가 많습니다. 잠시 후 다시 시도해 주세요.",
  email_address_not_authorized: "지금은 이 주소로 메일을 보낼 수 없습니다. 운영자에게 알려 주세요.",
};

export function ForgotPasswordForm() {
  const formId = useId();
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [mailedTo, setMailedTo] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const email = String(new FormData(form).get("email")).trim();
    const reject = (text: string) => {
      setError(text);
      focusFirstError(form, { email: text });
    };
    setError("");
    setMessage("");
    if (!isEmail(email)) return reject("이메일 주소를 적어 주세요.");

    const supabase = getBrowserSupabase();
    if (!supabase) return setMessage("아직 데이터베이스가 연결되지 않았습니다.");
    setSending(true);
    try {
      const { error: failed } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback`,
      });
      const code = failed?.code ?? "";
      if (!failed) setMailedTo(email);
      else if (code === "email_address_invalid" || code === "validation_failed")
        reject("이메일 주소를 다시 확인해 주세요.");
      else setMessage(MESSAGES[code] ?? "메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } catch {
      setMessage("서버에 연결하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSending(false);
    }
  }

  if (mailedTo)
    return (
      <div role="status">
        <h2 className="font-title text-2xl">메일함을 확인해 주세요</h2>
        {/* 가입한 주소인지 드러나지 않도록 항상 같은 말을 한다. */}
        <p className="mt-4 text-ash">
          <span className="text-ink">{mailedTo}</span>로 가입한 계정이 있다면 재설정 링크가
          도착합니다. 이 화면을 연 브라우저에서 링크를 눌러 주세요.
        </p>
        <p className="mt-4 text-sm text-ash">메일이 없으면 스팸함도 살펴봐 주세요.</p>
        <button
          type="button"
          onClick={() => setMailedTo(null)}
          className="btn btn-line mt-7 w-full sm:w-auto"
        >
          다시 보내기
        </button>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate method="post" className="space-y-6 text-left">
      <FormField
        form={formId}
        name="email"
        label="이메일"
        hint="가입할 때 쓴 주소로 재설정 링크를 보냅니다."
        error={error}
      >
        <input
          {...fieldProps(formId, "email", error, true)}
          type="email"
          autoComplete="email"
        />
      </FormField>
      <div className="text-center">
        <p role="alert" className="font-medium text-oxblood not-empty:mb-5">
          {message}
        </p>
        <button type="submit" disabled={sending} className="btn btn-solid w-full sm:w-auto sm:px-12">
          {sending ? "보내는 중" : "재설정 메일 받기"}
        </button>
        <p className="mt-6 text-sm text-ash">
          <Link href="/login" className="link-inline">
            로그인으로 돌아가기
          </Link>
        </p>
      </div>
    </form>
  );
}
