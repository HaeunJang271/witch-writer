"use client";

import Link from "next/link";
import { type FormEvent, useId, useState } from "react";
import { LIMITS } from "@/lib/constants";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { fieldProps, focusFirstError, FormField } from "./FormField";

type Errors = { password?: string; confirm?: string };

const FIELD_ERRORS: Record<string, Errors> = {
  same_password: { password: "지금 쓰는 비밀번호와 다른 것을 적어 주세요." },
  weak_password: { password: "더 길거나 복잡한 비밀번호를 적어 주세요." },
};

const EXPIRED = "재설정 시간이 지났습니다. 재설정 메일을 다시 받아 주세요.";
const MESSAGES: Record<string, string> = {
  session_not_found: EXPIRED,
  session_expired: EXPIRED,
  reauthentication_needed: EXPIRED,
  over_request_rate_limit: "시도 횟수가 많습니다. 잠시 후 다시 시도해 주세요.",
};

export function ResetPasswordForm({ email }: { email: string }) {
  const formId = useId();
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get("password"));
    const showErrors = (found: Errors) => {
      setErrors(found);
      focusFirstError(form, found);
    };
    setErrors({});
    setMessage("");
    if (password.length < LIMITS.password)
      return showErrors({ password: `비밀번호는 ${LIMITS.password}자 이상이어야 합니다.` });
    if (password !== data.get("confirm"))
      return showErrors({ confirm: "두 비밀번호가 서로 다릅니다." });

    const supabase = getBrowserSupabase();
    if (!supabase) return setMessage("아직 데이터베이스가 연결되지 않았습니다.");
    setSending(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (!error) return setDone(true);
      const code = error.code ?? "";
      if (FIELD_ERRORS[code]) showErrors(FIELD_ERRORS[code]);
      else if (error.name === "AuthSessionMissingError") setMessage(EXPIRED);
      else setMessage(MESSAGES[code] ?? "비밀번호를 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } catch {
      setMessage("서버에 연결하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSending(false);
    }
  }

  if (done)
    return (
      <div role="status">
        <h2 className="font-title text-2xl">비밀번호를 바꿨습니다</h2>
        <p className="mt-4 text-ash">지금 로그인된 상태입니다. 다음부터 새 비밀번호로 로그인해 주세요.</p>
        <Link href="/" className="btn btn-solid mt-7 w-full sm:w-auto">
          서가로 가기
        </Link>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate method="post" className="space-y-6 text-left">
      <p className="text-center text-[0.9375rem] text-ash">{email}</p>
      {/* 비밀번호 관리자가 어느 계정인지 알 수 있게 한다. */}
      <input type="text" hidden name="username" autoComplete="username" value={email} readOnly />
      <FormField
        form={formId}
        name="password"
        label="새 비밀번호"
        hint={`${LIMITS.password}자 이상 적어 주세요.`}
        error={errors.password}
      >
        <input
          {...fieldProps(formId, "password", errors.password, true)}
          type="password"
          autoComplete="new-password"
        />
      </FormField>
      <FormField form={formId} name="confirm" label="새 비밀번호 확인" error={errors.confirm}>
        <input
          {...fieldProps(formId, "confirm", errors.confirm)}
          type="password"
          autoComplete="new-password"
        />
      </FormField>
      <div className="text-center">
        <p role="alert" className="font-medium text-oxblood not-empty:mb-5">
          {message}
        </p>
        <button type="submit" disabled={sending} className="btn btn-solid w-full sm:w-auto sm:px-12">
          {sending ? "바꾸는 중" : "비밀번호 바꾸기"}
        </button>
      </div>
    </form>
  );
}
