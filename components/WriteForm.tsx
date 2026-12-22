"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, type ReactNode, useState } from "react";
import type { ManagedPost } from "@/lib/types";
import { CATEGORIES, DEFAULT_AUTHOR, LIMITS } from "@/lib/constants";
import { type FieldErrors, type PostField, validatePost } from "@/lib/validation";
import { ImagePicker, type PickedImage } from "./ImagePicker";

function Field({
  name,
  label,
  hint,
  error,
  children,
}: {
  name: PostField;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={name} className="mb-2 block text-[0.9375rem] font-medium">
        {label}
      </label>
      {children}
      {(error || hint) && (
        <p
          id={`${name}-note`}
          className={`mt-1.5 text-sm ${error ? "font-medium text-oxblood" : "text-ash"}`}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

class UploadError extends Error {}

async function uploadImage(blob?: Blob): Promise<string> {
  if (!blob) throw new UploadError("이미지를 읽지 못했습니다. 다시 골라 주세요.");
  const form = new FormData();
  form.append("file", blob, "image");
  const response = await fetch("/api/upload", { method: "POST", body: form });
  const result = await response.json().catch(() => null);
  if (!response.ok)
    throw new UploadError(result?.error ?? "이미지를 올리지 못했습니다. 다시 시도해 주세요.");
  return result.url;
}

type Editing = { post: ManagedPost; pin: string; onSaved: (post: ManagedPost) => void };

/** 새 글 작성. editing을 주면 PIN을 이미 확인한 글을 고친다. */
export function WriteForm({ editing }: { editing?: Editing }) {
  const old = editing?.post;
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [images, setImages] = useState<PickedImage[]>(() =>
    (old?.image_urls ?? []).map((url) => ({ key: url, preview: url, url })),
  );

  const showErrors = (form: HTMLFormElement, next: FieldErrors) => {
    setErrors(next);
    const first = Array.from(form.elements).find(
      (el) => el instanceof HTMLElement && el.id in next,
    );
    if (first instanceof HTMLElement) first.focus();
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body: Record<string, unknown> = Object.fromEntries(new FormData(form));
    if (editing) body.pin = editing.pin;
    setMessage("");

    const checked = validatePost(body);
    if (!checked.ok) return showErrors(form, checked.errors);

    setErrors({});
    setSending(true);
    try {
      const imageUrls: string[] = [];
      for (const image of images) {
        // 저장에 실패해 다시 누를 때 같은 이미지를 또 올리지 않는다.
        image.url ??= await uploadImage(image.blob);
        imageUrls.push(image.url);
      }

      const response = await fetch(editing ? `/api/posts/${editing.post.id}` : "/api/posts", {
        method: editing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, image_urls: imageUrls }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.errors) showErrors(form, result.errors);
        setMessage(result.error);
        return;
      }
      if (editing) return editing.onSaved(result.post);
      // 화면이 숨겨진 채 보존될 수 있으므로, 다음 글을 위해 비워 둔다.
      form.reset();
      images.forEach((image) => URL.revokeObjectURL(image.preview));
      setImages([]);
      router.push(`/write/done?id=${result.id}`);
    } catch (error) {
      setMessage(
        error instanceof UploadError
          ? error.message
          : "서버에 연결하지 못했습니다. 쓴 글은 그대로 있으니 다시 시도해 주세요.",
      );
    } finally {
      setSending(false);
    }
  }

  const control = (name: PostField, hasHint = false) => ({
    id: name,
    name,
    className: "field",
    "aria-invalid": errors[name] ? true : undefined,
    "aria-describedby": errors[name] || hasHint ? `${name}-note` : undefined,
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-7">
      <Field name="title" label="제목" error={errors.title}>
        <input {...control("title")} defaultValue={old?.title} maxLength={LIMITS.title} autoComplete="off" />
      </Field>

      <div className="grid gap-7 sm:grid-cols-2">
        <Field name="category" label="카테고리" error={errors.category}>
          <select {...control("category")} defaultValue={old?.category ?? ""}>
            <option value="" disabled>
              골라 주세요
            </option>
            {CATEGORIES.map(({ slug, label }) => (
              <option key={slug} value={label}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field name="author_name" label="닉네임 (선택)" error={errors.author_name}>
          <input
            {...control("author_name")}
            defaultValue={old?.author_name === DEFAULT_AUTHOR ? "" : old?.author_name}
            maxLength={LIMITS.author}
            placeholder={DEFAULT_AUTHOR}
            autoComplete="nickname"
          />
        </Field>
      </div>

      <Field name="author_link" label="SNS·틱톡 링크 (선택)" error={errors.author_link}>
        <input
          {...control("author_link")}
          defaultValue={old?.author_link ?? ""}
          type="url"
          maxLength={LIMITS.link}
          placeholder="https://"
          autoComplete="off"
        />
      </Field>

      <Field
        name="tags"
        label="태그 (선택)"
        hint={`쉼표로 나눠 ${LIMITS.tags}개까지 적을 수 있습니다.`}
        error={errors.tags}
      >
        <input
          {...control("tags", true)}
          defaultValue={old?.tags?.join(", ")}
          placeholder="보름달, 로즈마리"
          autoComplete="off"
        />
      </Field>

      <Field name="content" label="본문" error={errors.content}>
        <textarea
          {...control("content")}
          defaultValue={old?.content}
          rows={14}
          maxLength={LIMITS.content}
          className="field resize-y leading-loose"
        />
      </Field>

      <ImagePicker
        images={images}
        onChange={setImages}
        disabled={sending}
        error={errors.image_urls}
      />

      {!editing && (
        <Field
          name="pin"
          label="수정·삭제용 PIN"
          hint="글을 고치거나 지울 때 필요한 숫자 4자리입니다. 잊으면 되찾을 수 없습니다."
          error={errors.pin}
        >
          <input
            {...control("pin", true)}
            type="password"
            inputMode="numeric"
            maxLength={4}
            autoComplete="new-password"
            className="field block max-w-40 tracking-[0.4em]"
          />
        </Field>
      )}

      <div className="border-t border-silver pt-7 text-center">
        <p role="alert" className="font-medium text-oxblood not-empty:mb-5">
          {message}
        </p>
        <button
          type="submit"
          disabled={sending}
          className="btn btn-solid w-full sm:w-auto sm:px-12"
        >
          {sending ? "보내는 중" : editing ? "고친 글 보내기" : "글 보내기"}
        </button>
        <p className="mt-6 text-sm text-ash">
          {old?.status === "approved" &&
            "고친 글을 보내면 다시 확인을 마칠 때까지 공개 목록에서 내려갑니다. "}
          보내신 글은 운영자 확인을 거쳐 공개됩니다. 개인 의료·법률 조언, 광고, 타인 비방 글은
          게시되지 않습니다.
        </p>
      </div>
    </form>
  );
}
