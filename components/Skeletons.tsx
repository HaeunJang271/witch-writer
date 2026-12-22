export const FEED_GRID = "grid grid-cols-1 gap-4 sm:gap-5 sm:grid-cols-2 lg:grid-cols-3 lg:gap-7";

export function FeedSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">글을 불러오는 중입니다.</span>
      <div aria-hidden="true" className={FEED_GRID}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} className="rounded-[2px] border border-silver-soft bg-paper p-4 pt-9 sm:p-6 sm:pt-10">
            <div className="skeleton h-3 w-20" />
            <div className="skeleton mt-5 h-6 w-3/4" />
            <div className="skeleton mt-5 h-3" />
            <div className="skeleton mt-3 h-3 w-2/3" />
            <div className="skeleton mt-9 h-3 w-24" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function PostSkeleton() {
  return (
    <div role="status" className="mx-auto max-w-3xl pt-6 sm:pt-14">
      <span className="sr-only">글을 불러오는 중입니다.</span>
      <div aria-hidden="true">
        <div className="flex h-72 flex-col items-center justify-end gap-5 border border-silver-soft pb-12">
          <div className="skeleton h-3 w-20" />
          <div className="skeleton h-8 w-2/3" />
          <div className="skeleton h-3 w-40" />
        </div>
        <div className="mx-auto mt-14 max-w-2xl space-y-5">
          {["w-full", "w-11/12", "w-full", "w-4/5", "w-2/3"].map((w, i) => (
            <div key={i} className={`skeleton h-3.5 ${w}`} />
          ))}
        </div>
      </div>
    </div>
  );
}
