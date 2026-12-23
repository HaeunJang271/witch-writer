"use client";

import { type FormEvent, useId, useState } from "react";
import { boardPath } from "@/lib/board-path";
import { LIMITS } from "@/lib/constants";
import type { Board, OwnPost, Profile } from "@/lib/types";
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
export function WriteForm({
  profile,
  boards,
  post,
}: {
  profile: Profile;
  boards: Board[];
  post?: OwnPost;
}) {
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

    const checked = validatePost(body, boards);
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
      // 새로 불러와 쓰던 내용과 예전 목록이 남은 화면을 비운다. 숨긴 글은 공개 주소가 막혀 있다.
      window.location.assign(
        result.status === "approved" ? `/posts/${result.id}` : "/mypage?saved=1",
      );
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
        <FormField form={formId} name="category" label="게시판" error={errors.category}>
          <select {...control("category")} defaultValue={post?.category ?? ""}>
            <option value="" disabled>
              골라 주세요
            </option>
            {boards.map((board) => (
              <option key={board.id} value={board.label}>
                {boardPath(board, boards)}
              </option>
            ))}
          </select>
        </FormField>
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
      </div>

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
          {sending ? post ? "저장하는 중" : "올리는 중" : post ? "고친 글 저장" : "글 올리기"}
        </button>
        <p className="mt-6 text-sm text-ash">
          작성자는 내 닉네임 ‘{profile.nickname}’으로 표시됩니다.
          <br />
          {post?.status === "pending"
            ? "운영자가 숨긴 글입니다. 고쳐도 운영자가 다시 공개할 때까지 보이지 않습니다."
            : "올린 글은 바로 공개됩니다. 개인 의료·법률 조언, 광고, 타인 비방 글은 예고 없이 숨기거나 삭제할 수 있습니다."}
        </p>
      </div>
    </form>
  );
}
