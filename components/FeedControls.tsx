import { Search, X } from "lucide-react";
import Form from "next/form";
import Link from "next/link";
import { CategoryStrip } from "./CategoryStrip";
import { ALL_CATEGORY_LABEL, CATEGORIES, LIMITS } from "@/lib/constants";
import type { FeedFilter } from "@/lib/posts";

export function feedHref(filter: FeedFilter, change: Partial<FeedFilter> = {}) {
  // 조건을 바꾸면 처음부터 다시 보여 준다.
  const next = { ...filter, page: 1, ...change };
  const params = new URLSearchParams();
  if (next.category) params.set("category", next.category);
  if (next.q) params.set("q", next.q);
  if (next.sort !== "latest") params.set("sort", next.sort);
  if (next.page > 1) params.set("page", String(next.page));
  const query = params.toString();
  return query ? `/?${query}` : "/";
}

const SORTS = [
  { key: "latest", label: "최신순" },
  { key: "likes", label: "공감순" },
] as const;

export function FeedControls({ filter }: { filter: FeedFilter }) {
  const tabs = [{ slug: null, label: ALL_CATEGORY_LABEL }, ...CATEGORIES];
  return (
    <div className="mb-6 sm:mb-10">
      <nav aria-label="카테고리" className="border-y border-silver py-1.5">
        <CategoryStrip active={filter.category}>
          {tabs.map(({ slug, label }) => {
            const active = filter.category === slug;
            return (
              <li key={label} className="shrink-0">
                <Link
                  href={feedHref(filter, { category: slug })}
                  scroll={false}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-11 min-w-11 items-center justify-center text-[0.9375rem] transition-colors ${
                    active
                      ? "text-oxblood underline decoration-brass underline-offset-8"
                      : "text-ash hover:text-ink"
                  }`}
                >
                  {label}
                </Link>
              </li>
            );
          })}
        </CategoryStrip>
      </nav>

      <div className="mt-4 flex flex-col gap-2 sm:mt-6 sm:gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Form action="/" scroll={false} role="search" className="relative w-full sm:max-w-sm">
          {filter.category && <input type="hidden" name="category" value={filter.category} />}
          {filter.sort !== "latest" && <input type="hidden" name="sort" value={filter.sort} />}
          <input
            // 주소가 바뀌면 입력칸도 새 검색어로 맞춘다.
            key={filter.q}
            type="text"
            name="q"
            enterKeyHint="search"
            defaultValue={filter.q}
            maxLength={LIMITS.search}
            aria-label="제목, 본문, 태그 검색"
            placeholder="제목, 본문, 태그 검색"
            className="field pr-24"
          />
          <div className="absolute inset-y-0 right-0 flex">
            {filter.q && (
              <Link
                href={feedHref(filter, { q: "" })}
                scroll={false}
                aria-label="검색어 지우기"
                className="grid w-11 place-items-center text-ash hover:text-oxblood"
              >
                <X size={17} strokeWidth={1.25} />
              </Link>
            )}
            <button
              type="submit"
              aria-label="검색"
              className="grid w-11 place-items-center text-ash hover:text-oxblood"
            >
              <Search size={18} strokeWidth={1.25} />
            </button>
          </div>
        </Form>

        <div role="group" aria-label="정렬" className="flex justify-end divide-x divide-silver">
          {SORTS.map(({ key, label }) => (
            <Link
              key={key}
              href={feedHref(filter, { sort: key })}
              scroll={false}
              aria-current={filter.sort === key ? "true" : undefined}
              className={`flex min-h-11 items-center px-4 text-sm last:pr-0 ${
                filter.sort === key ? "text-oxblood" : "text-ash hover:text-ink"
              }`}
            >
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
