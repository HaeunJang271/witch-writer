import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import { FeedControls, feedHref } from "@/components/FeedControls";
import { TallVine, VineLine } from "@/components/NouveauOrnaments";
import { Notice } from "@/components/Notice";
import { PostCard } from "@/components/PostCard";
import { SITE } from "@/components/SiteHeader";
import { FEED_GRID, FeedSkeleton } from "@/components/Skeletons";
import { type BoardList, getBoards } from "@/lib/boards";
import { type FeedFilter, getFeed, parseFeedFilter } from "@/lib/posts";

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <>
      <section className="flex items-center justify-center gap-10 py-9 sm:py-14 lg:gap-20">
        <TallVine className="hidden md:block" />
        <div className="flex flex-col items-center text-center">
          <VineLine className="mb-5 md:hidden" />
          {/* 모바일 메뉴 바에는 짧은 이름만 있어서 여기서 전체 이름을 보여 준다. */}
          <p className="mb-3 font-title text-[1.75rem] leading-tight tracking-wide md:hidden">
            {SITE.name}
          </p>
          <h1 className="max-w-[17em] font-title leading-relaxed max-md:text-ash md:text-[2rem]">
            {SITE.intro}
          </h1>
        </div>
        <TallVine flip className="hidden md:block" />
      </section>

      <Suspense fallback={<FeedSkeleton />}>
        <Feed searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function Feed({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const params = await searchParams;
  await connection(); // try 안에서 부르면 미리 렌더링을 멈추는 신호까지 오류로 잡는다.
  let list: BoardList;
  try {
    list = await getBoards();
  } catch (error) {
    console.error("[Feed]", error instanceof Error ? error.message : error);
    return <LoadFailed href="/" />;
  }
  const filter = parseFeedFilter(params, list.boards);
  const { category, q, sort } = filter;
  return (
    <>
      <FeedControls filter={filter} boards={list.boards} />
      <Suspense key={JSON.stringify([category, q, sort])} fallback={<FeedSkeleton />}>
        <PostList filter={filter} list={list} />
      </Suspense>
    </>
  );
}

function LoadFailed({ href }: { href: string }) {
  return (
    <Notice title="글을 불러오지 못했습니다">
      <p>잠시 후 다시 시도해 주세요.</p>
      <a href={href} className="btn btn-line text-ink">
        다시 불러오기
      </a>
    </Notice>
  );
}

async function PostList({ filter, list }: { filter: FeedFilter; list: BoardList }) {
  const feed = await getFeed(filter, list);

  if (feed.status === "unconfigured")
    return (
      <Notice title="서가가 아직 연결되지 않았습니다">
        <p>
          .env.local에 Supabase 주소와 키를 넣고 서버를 다시 시작하면 글이 여기에
          나타납니다.
        </p>
      </Notice>
    );

  if (feed.status === "error") return <LoadFailed href={feedHref(filter)} />;

  const { posts, hasMore } = feed;

  if (posts.length === 0)
    return filter.q ? (
      <Notice title="찾는 글이 없습니다">
        <p>‘{filter.q}’에 맞는 글이 없습니다. 다른 낱말로 찾아보세요.</p>
        <Link href="/" className="btn btn-line text-ink">
          전체 글 보기
        </Link>
      </Notice>
    ) : (
      <Notice title="아직 비어 있는 서가입니다">
        <p>이 자리에 첫 번째 글을 꽂아 주세요.</p>
        <Link href="/write" className="btn btn-line text-ink">
          글 남기기
        </Link>
      </Notice>
    );

  return (
    <>
      <ul className={FEED_GRID}>
        {posts.map((post, i) => (
          <PostCard key={post.id} post={post} lead={i === 0 && posts.length > 1} />
        ))}
      </ul>
      {hasMore && (
        <div className="mt-10 text-center">
          <Link
            href={feedHref(filter, { page: filter.page + 1 })}
            scroll={false}
            className="btn btn-line"
          >
            글 더 보기
          </Link>
        </div>
      )}
    </>
  );
}
