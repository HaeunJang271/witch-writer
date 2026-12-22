import { ExternalLink } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { CATEGORIES } from "@/lib/constants";
import { formatDate } from "@/lib/format";
import type { Post } from "@/lib/types";
import { ArchFrame, DiamondDivider } from "./NouveauOrnaments";
import { PostImages } from "./PostImages";

/** 공개 상세 페이지의 글 화면. children에는 하단 버튼이 들어간다. */
export function PostArticle({ post, children }: { post: Post; children?: ReactNode }) {
  const slug = CATEGORIES.find((c) => c.label === post.category)?.slug;

  return (
    <article className="mx-auto max-w-3xl pt-6 sm:pt-14">
      <ArchFrame>
        <Link
          href={slug ? `/?category=${slug}` : "/"}
          className="link-inline text-sm text-oxblood"
        >
          {post.category}
        </Link>
        <h1 className="mt-4 font-title text-[1.625rem] leading-snug wrap-anywhere sm:text-[2.5rem]">
          {post.title}
        </h1>
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[0.9375rem] text-ash">
          {post.author_link ? (
            <a
              href={post.author_link}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
              className="inline-flex min-h-11 items-center gap-1.5 text-ink underline decoration-silver underline-offset-4 hover:decoration-brass"
            >
              {post.author_name}
              <ExternalLink size={14} strokeWidth={1.25} aria-label="새 창에서 열림" />
            </a>
          ) : (
            <span className="text-ink">{post.author_name}</span>
          )}
          <time dateTime={post.created_at}>{formatDate(post.created_at)}</time>
        </div>
      </ArchFrame>

      <div className="mx-auto max-w-2xl">
        <div className="dropcap mt-10 text-[15px] leading-8 wrap-anywhere whitespace-pre-wrap first-letter:text-4xl first-letter:leading-none sm:mt-16 sm:text-[1.0625rem] sm:leading-[2] sm:first-letter:text-5xl sm:first-letter:leading-none">
          {post.content}
        </div>

        <PostImages urls={post.image_urls ?? []} title={post.title} />

        {post.tags && post.tags.length > 0 && (
          <ul aria-label="태그" className="mt-12 flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <li key={tag}>
                <Link
                  href={`/?q=${encodeURIComponent(tag)}`}
                  className="flex min-h-11 min-w-11 items-center justify-center border border-silver px-3 py-1 text-sm text-ash transition-colors hover:border-brass hover:text-ink"
                >
                  {tag}
                </Link>
              </li>
            ))}
          </ul>
        )}

        <DiamondDivider className="my-12" />
        {children}
      </div>
    </article>
  );
}
