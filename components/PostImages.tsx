"use client";

import { ChevronLeft, ChevronRight, X } from "lucide-react";
import Image from "next/image";
import { useState } from "react";
import { Modal } from "./Modal";

const control =
  "grid size-11 place-items-center border border-silver bg-paper text-ink transition-colors hover:border-brass hover:text-oxblood focus-visible:outline-alabaster";

export function PostImages({ urls, title }: { urls: string[]; title: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (urls.length === 0) return null;

  const single = urls.length === 1;
  const alt = (i: number) => `${title} 첨부 이미지${single ? "" : ` ${i + 1}`}`;
  const move = (step: number) =>
    setOpen((i) => (i === null ? i : (i + step + urls.length) % urls.length));

  return (
    <>
      <ul
        className={`mt-10 grid gap-2 sm:mt-12 sm:gap-3 ${["", "grid-cols-2", "grid-cols-3"][urls.length - 1] ?? "grid-cols-3"}`}
      >
        {urls.map((url, i) => (
          <li key={url}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              aria-label={`${alt(i)} 크게 보기`}
              className="block w-full border border-silver bg-paper p-1.5 transition-colors duration-300 hover:border-brass sm:p-2"
            >
              {single ? (
                <Image
                  src={url}
                  alt=""
                  width={1200}
                  height={900}
                  sizes="(min-width: 640px) 672px, 100vw"
                  className="h-auto w-full"
                />
              ) : (
                <span className="relative block aspect-[4/5]">
                  <Image
                    src={url}
                    alt=""
                    fill
                    sizes="(min-width: 640px) 336px, 50vw"
                    className="object-cover"
                  />
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {open !== null && (
        <Modal
          aria-label={alt(open)}
          onClose={() => setOpen(null)}
          className="m-0 h-dvh max-h-none w-full max-w-none bg-transparent backdrop:bg-ink/95"
        >
          <div
            className="flex h-full flex-col justify-center gap-4 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))]"
            onClick={() => setOpen(null)}
            onKeyDown={(event) => {
              if (event.key === "ArrowLeft") move(-1);
              if (event.key === "ArrowRight") move(1);
            }}
          >
            <div className="relative max-h-[80dvh] min-h-0 flex-1">
              <Image
                key={urls[open]}
                src={urls[open]}
                alt={alt(open)}
                fill
                sizes="100vw"
                className="object-contain"
              />
            </div>
            <div
              className="flex items-center justify-center gap-3"
              onClick={(event) => event.stopPropagation()}
            >
              {!single && (
                <button
                  type="button"
                  onClick={() => move(-1)}
                  aria-label="이전 이미지"
                  className={control}
                >
                  <ChevronLeft size={20} strokeWidth={1.25} />
                </button>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => setOpen(null)}
                aria-label="닫기"
                className={control}
              >
                <X size={20} strokeWidth={1.25} />
              </button>
              {!single && (
                <button
                  type="button"
                  onClick={() => move(1)}
                  aria-label="다음 이미지"
                  className={control}
                >
                  <ChevronRight size={20} strokeWidth={1.25} />
                </button>
              )}
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
