"use client";

import { ImagePlus, X } from "lucide-react";
import Image from "next/image";
import { type ChangeEvent, useState } from "react";
import { IMAGE_TYPES, MAX_IMAGES } from "@/lib/images";
import { prepareImage } from "@/lib/prepare-image";

export type PickedImage = {
  key: string;
  /** 새로 고른 이미지에만 있다. 이미 올라간 이미지는 url만 있다. */
  blob?: Blob;
  preview: string;
  /** 업로드를 마치면 채워진다. */
  url?: string;
};

export function ImagePicker({
  form,
  images,
  onChange,
  disabled,
  error,
}: {
  form: string;
  images: PickedImage[];
  onChange: (images: PickedImage[]) => void;
  disabled: boolean;
  error?: string;
}) {
  const [problem, setProblem] = useState("");
  const [reading, setReading] = useState(false);
  const locked = disabled || reading;
  const shown = problem || error;

  async function pick(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const files = Array.from(input.files ?? []);
    input.value = ""; // 같은 파일을 다시 고를 수 있게 한다.
    const room = MAX_IMAGES - images.length;
    let issue = files.length > room ? `이미지는 ${MAX_IMAGES}장까지 올릴 수 있습니다.` : "";

    setReading(true);
    const added: PickedImage[] = [];
    for (const file of files.slice(0, room)) {
      try {
        const blob = await prepareImage(file);
        added.push({
          key: `${Date.now()}-${added.length}`,
          blob,
          preview: URL.createObjectURL(blob),
        });
      } catch (cause) {
        issue = cause instanceof Error ? cause.message : "이미지를 읽지 못했습니다.";
      }
    }
    onChange([...images, ...added]);
    setProblem(issue);
    setReading(false);
  }

  function remove(image: PickedImage) {
    URL.revokeObjectURL(image.preview);
    onChange(images.filter((other) => other !== image));
    setProblem("");
  }

  return (
    <fieldset aria-describedby={`${form}-image_urls-note`}>
      <legend className="mb-2 text-[0.9375rem] font-medium">이미지 (선택)</legend>
      <ul className="grid grid-cols-3 gap-2 sm:gap-3">
        {images.map((image, i) => (
          <li key={image.key} className="relative aspect-square border border-silver bg-paper">
            <Image
              src={image.preview}
              alt={`고른 이미지 ${i + 1}`}
              fill
              unoptimized
              className="object-cover p-1"
            />
            <button
              type="button"
              onClick={() => remove(image)}
              disabled={locked}
              aria-label={`이미지 ${i + 1} 빼기`}
              className="absolute top-0 right-0 grid size-11 place-items-center border border-silver bg-paper transition-colors hover:border-brass hover:text-oxblood"
            >
              <X size={17} strokeWidth={1.25} />
            </button>
          </li>
        ))}
        {images.length < MAX_IMAGES && (
          <li>
            <label className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 border border-silver bg-paper px-1 text-center text-sm text-ash transition-colors focus-within:border-oxblood hover:border-brass">
              <ImagePlus size={22} strokeWidth={1.25} aria-hidden="true" />
              {reading ? "읽는 중" : "이미지 고르기"}
              <input
                data-field="image_urls"
                type="file"
                accept={IMAGE_TYPES.join(",")}
                multiple
                disabled={locked}
                onChange={pick}
                className="sr-only"
              />
            </label>
          </li>
        )}
      </ul>
      <p
        id={`${form}-image_urls-note`}
        role="status"
        className={`mt-1.5 text-sm ${shown ? "font-medium text-oxblood" : "text-ash"}`}
      >
        {shown ||
          `JPG, PNG, WebP를 ${MAX_IMAGES}장까지, 한 장에 5MB까지 올릴 수 있습니다. 사진에 담긴 위치 정보는 지우고 올립니다.`}
      </p>
    </fieldset>
  );
}
