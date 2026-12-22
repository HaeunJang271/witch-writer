import type { Post } from "@/lib/types";
import { PostImages } from "./PostImages";

/** 목록 안에서 펼쳐 보는 글: 본문 전체, 첨부 이미지, 작성자 링크, 태그 */
export function PostPreview({ post }: { post: Post }) {
  return (
    <div className="mt-5 border border-silver bg-paper px-4 py-6 sm:px-10 sm:py-9">
      <div className="mx-auto max-w-2xl">
        <p className="text-[15px] leading-8 wrap-anywhere whitespace-pre-wrap">{post.content}</p>
        <PostImages urls={post.image_urls ?? []} title={post.title} />
        {(post.author_link || (post.tags && post.tags.length > 0)) && (
          <dl className="mt-8 grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-2 border-t border-silver-soft pt-5 text-sm">
            {post.author_link && (
              <>
                <dt className="text-ash">링크</dt>
                <dd>
                  <a
                    href={post.author_link}
                    target="_blank"
                    rel="noopener noreferrer nofollow"
                    className="link-inline"
                  >
                    {post.author_link}
                  </a>
                </dd>
              </>
            )}
            {post.tags && post.tags.length > 0 && (
              <>
                <dt className="text-ash">태그</dt>
                <dd>{post.tags.join(", ")}</dd>
              </>
            )}
          </dl>
        )}
      </div>
    </div>
  );
}
