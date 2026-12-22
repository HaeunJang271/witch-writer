"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import { CATEGORIES, LIMITS } from "@/lib/constants";
import type { OwnPost, Profile } from "@/lib/types";
import { type FieldErrors, type PostField, validatePost } from "@/lib/validation";
import { fieldProps, focusFirstError, FormField } from "./FormField";
import { ImagePicker, type PickedImage } from "./ImagePicker";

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

/** 새 글 작성. post를 주면 그 글을 고친다. */
export function WriteForm({ profile, post }: { profile: Profile; post?: OwnPost }) {
  const router = useRouter();
  const formId = useId();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [images, setImages] = useState<PickedImage[]>(() =>
    (post?.image_urls ?? []).map((url) => ({ key: url, preview: url, url })),
  );

  const showErrors = (form: HTMLFormElement, next: FieldErrors) => {
    setErrors(next);
    focusFirstError(form, next);
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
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

      const response = await fetch(post ? `/api/posts/${post.id}` : "/api/posts", {
        method: post ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, image_urls: imageUrls }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (result.errors) showErrors(form, result.errors);
        setMessage(
          response.status === 401
            ? "로그인이 풀렸습니다. 새 탭에서 로그인한 뒤 여기서 다시 보내 주세요. 쓴 글은 그대로 있습니다."
            : result.error,
        );
        return;
      }
      // 새로 불러와 예전 내용이 남은 화면을 비운다.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      if (post) return window.location.assign("/mypage?saved=1");
      // 화면이 숨겨진 채 보존될 수 있으므로, 다음 글을 위해 비워 둔다.
      form.reset();
      images.forEach((image) => URL.revokeObjectURL(image.preview));
      setImages([]);
      router.push("/write/done");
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

  const control = (name: PostField, hasHint = false) => fieldProps(formId, name, errors[name], hasHint);

  return (
    <form onSubmit={submit} noValidate className="space-y-7">
      <FormField form={formId} name="title" label="제목" error={errors.title}>
        <input
          {...control("title")}
          defaultValue={post?.title}
          maxLength={LIMITS.title}
          autoComplete="off"
        />
      </FormField>

      <div className="grid gap-7 sm:grid-cols-2">
        <FormField form={formId} name="category" label="카테고리" error={errors.category}>
          <select {...control("category")} defaultValue={post?.category ?? ""}>
            <option value="" disabled>
              골라 주세요
            </option>
            {CATEGORIES.map(({ slug, label }) => (
              <option key={slug} value={label}>
                {label}
              </option>
            ))}
          </select>
        </FormField>
        <FormField
          form={formId}
          name="author_name"
          label="작성자 이름"
          hint="비워 두면 내 닉네임으로 표시됩니다."
          error={errors.author_name}
        >
          <input
            {...control("author_name", true)}
            defaultValue={post?.author_name ?? profile.nickname}
            maxLength={LIMITS.author}
            placeholder={profile.nickname}
            autoComplete="nickname"
          />
        </FormField>
      </div>

      <FormField form={formId} name="author_link" label="SNS·틱톡 링크 (선택)" error={errors.author_link}>
        <input
          {...control("author_link")}
          defaultValue={(post ? post.author_link : profile.sns_link) ?? ""}
          type="url"
          maxLength={LIMITS.link}
          placeholder="https://"
          autoComplete="off"
        />
      </FormField>

      <FormField
        form={formId}
        name="tags"
        label="태그 (선택)"
        hint={`쉼표로 나눠 ${LIMITS.tags}개까지 적을 수 있습니다.`}
        error={errors.tags}
      >
        <input
          {...control("tags", true)}
          defaultValue={post?.tags?.join(", ")}
          placeholder="보름달, 로즈마리"
          autoComplete="off"
        />
      </FormField>

      <FormField form={formId} name="content" label="본문" error={errors.content}>
        <textarea
          {...control("content")}
          defaultValue={post?.content}
          rows={14}
          maxLength={LIMITS.content}
          className="field resize-y leading-loose"
        />
      </FormField>

      <ImagePicker
        form={formId}
        images={images}
        onChange={setImages}
        disabled={sending}
        error={errors.image_urls}
      />

      <div className="border-t border-silver pt-7 text-center">
        <p role="alert" className="font-medium text-oxblood not-empty:mb-5">
          {message}
        </p>
        <button
          type="submit"
          disabled={sending}
          className="btn btn-solid w-full sm:w-auto sm:px-12"
        >
          {sending ? "보내는 중" : post ? "고친 글 보내기" : "글 보내기"}
        </button>
        <p className="mt-6 text-sm text-ash">
          {post?.status === "approved" &&
            "고친 글을 보내면 다시 확인을 마칠 때까지 공개 목록에서 내려갑니다. "}
          보내신 글은 운영자 확인을 거쳐 공개됩니다. 개인 의료·법률 조언, 광고, 타인 비방 글은
          게시되지 않습니다.
        </p>
      </div>
    </form>
  );
}
