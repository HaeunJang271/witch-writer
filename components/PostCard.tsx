import { Heart, Pin } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { excerpt, formatDate } from "@/lib/format";
import type { Post } from "@/lib/types";
import { CardArch } from "./NouveauOrnaments";

export function PostCard({ post, lead = false }: { post: Post; lead?: boolean }) {
  const thumbnail = post.image_urls?.[0];
  return (
    <li className={lead ? "sm:col-span-2" : undefined}>
      <Link
        href={`/posts/${post.id}`}
        className={`group relative flex h-full flex-col gap-5 rounded-[2px] border border-silver bg-paper p-4 pt-9 wrap-break-word transition-colors duration-300 hover:border-brass sm:p-6 sm:pt-10 ${
          lead ? "sm:flex-row sm:gap-7" : ""
        }`}
      >
        <CardArch className="absolute top-1.5 left-1/2 -translate-x-1/2" />
        {thumbnail && (
          <span
            className={`relative block aspect-[3/2] shrink-0 border border-silver ${
              lead ? "sm:aspect-auto sm:min-h-64 sm:w-2/5" : ""
            }`}
          >
            <Image
              src={thumbnail}
              alt=""
              fill
              sizes="(min-width: 1024px) 350px, (min-width: 640px) 45vw, 90vw"
              className="object-cover p-1"
            />
          </span>
        )}
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="flex justify-between gap-4 text-[0.8125rem] text-ash">
            <span className="flex min-w-0 flex-wrap items-center gap-x-3 text-oxblood">
              {post.pinned && (
                <span className="flex items-center gap-1">
                  <Pin size={13} strokeWidth={1.25} aria-hidden="true" />
                  고정
                </span>
              )}
              {post.category}
            </span>
            <time className="shrink-0" dateTime={post.created_at}>{formatDate(post.created_at)}</time>
          </p>
          <h2
            className={`mt-3 line-clamp-3 font-title leading-snug transition-colors duration-300 group-hover:text-oxblood ${
              lead ? "text-2xl sm:text-[2rem]" : "text-xl"
            }`}
          >
            {post.title}
          </h2>
          <p className="mt-3 mb-6 line-clamp-2 text-[0.9375rem] text-ash">
            {excerpt(post.content)}
          </p>
          <p className="mt-auto flex items-center justify-between gap-4 border-t border-silver-soft pt-4 text-sm">
            <span className="min-w-0 truncate">{post.author_name}</span>
            <span className="flex shrink-0 items-center gap-1.5 text-ash tabular-nums">
              <Heart size={15} strokeWidth={1.25} aria-hidden="true" />
              <span className="sr-only">공감</span>
              {post.likes}
            </span>
          </p>
        </div>
      </Link>
    </li>
  );
}
