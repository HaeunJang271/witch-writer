"use client";

import Link from "next/link";
import { type FormEvent, useId, useState } from "react";
import { LIMITS } from "@/lib/constants";
import { withNext } from "@/lib/safe-next";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { isEmail, type ProfileErrors, validateProfile } from "@/lib/validation";
import { fieldProps, focusFirstError, FormField } from "./FormField";

type Errors = ProfileErrors & { email?: string; password?: string };

const FIELD_ERRORS: Record<string, Errors> = {
  user_already_exists: { email: "이미 가입한 이메일입니다. 로그인해 주세요." },
  email_exists: { email: "이미 가입한 이메일입니다. 로그인해 주세요." },
  email_address_invalid: { email: "쓸 수 없는 이메일 주소입니다." },
  validation_failed: { email: "이메일 주소를 다시 확인해 주세요." },
  weak_password: { password: "더 길거나 복잡한 비밀번호를 적어 주세요." },
};

const MESSAGES: Record<string, string> = {
  over_email_send_rate_limit: "확인 메일을 너무 자주 보냈습니다. 한 시간쯤 뒤 다시 시도해 주세요.",
  over_request_rate_limit: "시도 횟수가 많습니다. 잠시 후 다시 시도해 주세요.",
  email_address_not_authorized: "지금은 이 주소로 확인 메일을 보낼 수 없습니다. 운영자에게 알려 주세요.",
  signup_disabled: "지금은 새로 가입할 수 없습니다.",
};

export function SignupForm({ next }: { next: string }) {
  const formId = useId();
  const [errors, setErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [mailedTo, setMailedTo] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const email = String(data.email).trim();
    const password = String(data.password);
    const profile = validateProfile(data);
    const found: Errors = profile.ok ? {} : { ...profile.errors };
    if (!isEmail(email)) found.email = "이메일 주소를 적어 주세요.";
    if (password.length < LIMITS.password)
      found.password = `비밀번호는 ${LIMITS.password}자 이상이어야 합니다.`;
    setErrors(found);
    setMessage("");
    if (!profile.ok || Object.keys(found).length > 0) return focusFirstError(form, found);

    const supabase = getBrowserSupabase();
    if (!supabase) return setMessage("아직 데이터베이스가 연결되지 않았습니다.");
    setSending(true);
    try {
      const { nickname, sns_link } = profile.value;
      const { data: result, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { nickname, sns_link },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        const code = error.code ?? "";
        if (FIELD_ERRORS[code]) {
          setErrors(FIELD_ERRORS[code]);
          focusFirstError(form, FIELD_ERRORS[code]);
        } else setMessage(MESSAGES[code] ?? "가입하지 못했습니다. 잠시 후 다시 시도해 주세요.");
        setSending(false);
        return;
      }
      if (!result.session) {
        // 이메일 인증이 켜져 있다. 프로필은 확인 링크를 누를 때 만든다.
        setMailedTo(email);
        setSending(false);
        return;
      }
      // 실패해도 글을 쓰거나 내 서재를 열 때 다시 만들므로 가입은 그대로 마친다.
      await fetch("/api/profile", { method: "POST" }).catch(() => null);
      window.location.assign(next);
    } catch {
      setMessage("서버에 연결하지 못했습니다. 다시 시도해 주세요.");
      setSending(false);
    }
  }

  if (mailedTo)
    return (
      <div role="status">
        <h2 className="font-title text-2xl">메일함을 확인해 주세요</h2>
        <p className="mt-4 text-ash">
          <span className="text-ink">{mailedTo}</span>로 확인 메일을 보냈습니다. 메일함의 확인
          링크를 눌러 주세요. 이 브라우저에서 열면 바로 로그인됩니다.
        </p>
        <p className="mt-4 text-sm text-ash">
          메일이 없으면 스팸함도 살펴봐 주세요. 이미 가입한 주소라면 메일이 가지 않습니다.
        </p>
        <Link href={withNext("/login", next)} className="btn btn-line mt-7 w-full sm:w-auto">
          로그인하러 가기
        </Link>
      </div>
    );

  return (
    <form onSubmit={submit} noValidate method="post" className="space-y-6 text-left">
      <FormField form={formId} name="email" label="이메일" error={errors.email}>
        <input {...fieldProps(formId, "email", errors.email)} type="email" autoComplete="email" />
      </FormField>
      <FormField
        form={formId}
        name="password"
        label="비밀번호"
        hint={`${LIMITS.password}자 이상 적어 주세요.`}
        error={errors.password}
      >
        <input
          {...fieldProps(formId, "password", errors.password, true)}
          type="password"
          autoComplete="new-password"
        />
      </FormField>
      <FormField
        form={formId}
        name="nickname"
        label="닉네임"
        hint="글에 작성자 이름으로 표시됩니다."
        error={errors.nickname}
      >
        <input
          {...fieldProps(formId, "nickname", errors.nickname, true)}
          maxLength={LIMITS.author}
          autoComplete="nickname"
        />
      </FormField>
      <FormField form={formId} name="sns_link" label="SNS 링크 (선택)" error={errors.sns_link}>
        <input
          {...fieldProps(formId, "sns_link", errors.sns_link)}
          type="url"
          maxLength={LIMITS.link}
          placeholder="https://"
          autoComplete="off"
        />
      </FormField>
      <div className="text-center">
        <p role="alert" className="font-medium text-oxblood not-empty:mb-5">
          {message}
        </p>
        <button type="submit" disabled={sending} className="btn btn-solid w-full sm:w-auto sm:px-12">
          {sending ? "가입하는 중" : "회원가입"}
        </button>
        <p className="mt-6 text-sm text-ash">
          이미 계정이 있다면{" "}
          <Link
            href={withNext("/login", next)}
            className="link-inline"
          >
            로그인
          </Link>
        </p>
      </div>
    </form>
  );
}
