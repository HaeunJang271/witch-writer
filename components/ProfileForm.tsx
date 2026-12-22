"use client";

import { type FormEvent, useId, useState } from "react";
import { LIMITS } from "@/lib/constants";
import type { Profile } from "@/lib/types";
import { type ProfileErrors, validateProfile } from "@/lib/validation";
import { fieldProps, focusFirstError, FormField } from "./FormField";

export function ProfileForm({ profile }: { profile: Profile }) {
  const formId = useId();
  const [errors, setErrors] = useState<ProfileErrors>({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    const checked = validateProfile(body);
    setMessage("");
    if (!checked.ok) {
      setErrors(checked.errors);
      return focusFirstError(form, checked.errors);
    }
    setErrors({});
    setSending(true);
    try {
      const response = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) {
        setErrors(result.errors ?? {});
        return setMessage(result.error);
      }
      setMessage("프로필을 저장했습니다. 이미 쓴 글과 댓글에도 이 닉네임이 나옵니다.");
    } catch {
      setMessage("서버에 연결하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-6">
      <div className="grid gap-6 sm:grid-cols-2">
        <FormField form={formId} name="nickname" label="닉네임" error={errors.nickname}>
          <input
            {...fieldProps(formId, "nickname", errors.nickname)}
            defaultValue={profile.nickname}
            maxLength={LIMITS.author}
            autoComplete="nickname"
          />
        </FormField>
        <FormField form={formId} name="sns_link" label="SNS 링크 (선택)" error={errors.sns_link}>
          <input
            {...fieldProps(formId, "sns_link", errors.sns_link)}
            type="url"
            defaultValue={profile.sns_link ?? ""}
            maxLength={LIMITS.link}
            placeholder="https://"
            autoComplete="off"
          />
        </FormField>
      </div>
      <FormField form={formId} name="bio" label="한 줄 소개 (선택)" error={errors.bio}>
        <input
          {...fieldProps(formId, "bio", errors.bio)}
          defaultValue={profile.bio ?? ""}
          maxLength={LIMITS.bio}
          autoComplete="off"
        />
      </FormField>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="submit" disabled={sending} className="btn btn-line w-full sm:w-auto">
          {sending ? "저장하는 중" : "프로필 저장"}
        </button>
        <p role="status" className="text-[0.9375rem] text-ash">
          {message}
        </p>
      </div>
    </form>
  );
}
