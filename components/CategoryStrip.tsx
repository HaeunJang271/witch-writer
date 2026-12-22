"use client";

import { type ReactNode, useEffect, useRef } from "react";

/** 모바일에서는 옆으로 미는 한 줄, 넓은 화면에서는 가운데 정렬. 고른 카테고리가 보이게 맞춘다. */
export function CategoryStrip({
  active,
  children,
}: {
  active: string | null;
  children: ReactNode;
}) {
  const strip = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const list = strip.current;
    const item = list?.querySelector("[aria-current]")?.parentElement;
    if (!list || !item) return;
    list.scrollLeft = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
  }, [active]);

  return (
    <ul
      ref={strip}
      className="scrollbar-none relative -mx-4 flex gap-x-5 overflow-x-auto overscroll-x-contain px-4 whitespace-nowrap sm:-mx-8 sm:gap-x-7 sm:px-8 md:mx-0 md:flex-wrap md:justify-center md:overflow-visible md:px-0"
    >
      {children}
    </ul>
  );
}
