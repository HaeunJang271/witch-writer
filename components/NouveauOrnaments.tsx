import type { ReactNode, SVGProps } from "react";

/** 모든 문양은 1px 선으로만 그린다. 색은 부모의 text-* 로 바꿀 수 있다. */
function Ornament({ className = "", children, ...props }: SVGProps<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth={1}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 text-brass ${className}`}
      {...props}
    >
      {children}
    </svg>
  );
}

/** 같은 그림을 세로축으로 뒤집어 대칭으로 놓는다. */
function Mirrored({ width, children }: { width: number; children: ReactNode }) {
  return (
    <>
      <g>{children}</g>
      <g transform={`translate(${width} 0) scale(-1 1)`}>{children}</g>
    </>
  );
}

/** 초승달과 마름모: 헤더 중앙 */
export function CrescentEmblem({ className = "" }: { className?: string }) {
  return (
    <Ornament viewBox="0 0 160 24" width={160} height={24} className={`h-auto w-full max-w-40 ${className}`}>
      <path d="M83.5 4.8A8 8 0 1 0 83.5 19.2A8.6 8.6 0 0 1 83.5 4.8Z" />
      <Mirrored width={160}>
        <path d="M2 12H48" />
        <path d="M54 8.5L57.5 12L54 15.5L50.5 12Z" />
      </Mirrored>
    </Ornament>
  );
}

/** 가운데에서 양쪽으로 뻗는 덩굴 */
export function VineLine({ className = "" }: { className?: string }) {
  return (
    <Ornament viewBox="0 0 240 28" width={240} height={28} className={`h-auto w-full max-w-60 ${className}`}>
      <path d="M120 8L125 14L120 20L115 14Z" />
      <Mirrored width={240}>
        <path d="M128 14C140 14 146 5 157 5C167 5 170 18 161 19C155 19.5 154 12.5 159 12" />
        <path d="M143 9C158 22 178 20 194 14S224 13 238 14" />
        <path d="M184 17C187 9 194 6 201 6C200 12 194 16 184 17Z" />
        <path d="M172 18.5C176 24 183 26 189 24C186 19 180 17 172 18.5Z" />
      </Mirrored>
    </Ornament>
  );
}

/** 카드 위쪽 테두리에 얹는 작은 뾰족 아치 */
export function CardArch({ className = "" }: { className?: string }) {
  return (
    <Ornament viewBox="0 0 88 20" width={88} height={20} className={`h-auto w-full max-w-22 ${className}`}>
      <Mirrored width={88}>
        <path d="M44 1C41 9 33 12 22 12.5C12 13 5 14.5 1 19" />
        <path d="M44 9C41 14 35 16 28 16C22 16 20 19 23 19.3" />
      </Mirrored>
    </Ornament>
  );
}

/** 첫 화면 바깥 여백에 서는 덩굴. 부모는 본문 폭의 relative 요소여야 한다. (왼쪽 기준, flip이면 오른쪽) */
export function SideVine({ flip }: { flip?: boolean }) {
  // 여백이 좁으면 max-w-full로 줄어든다. 감싸는 div에 z-index를 주면 곱하기 합성이 끊긴다.
  return (
    <div
      className={`pointer-events-none absolute inset-y-0 hidden w-[calc(50vw-34rem)] px-4 select-none xl:block ${flip ? "left-full" : "right-full"}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/ornaments/vine.png"
        alt=""
        aria-hidden="true"
        loading="lazy"
        draggable={false}
        className={`sticky top-[calc(50dvh-13rem)] mx-auto w-28 max-w-full opacity-75 mix-blend-multiply lg:w-32 ${flip ? "scale-x-[-1]" : ""}`}
      />
    </div>
  );
}

/** ─── ◇ ─── */
export function DiamondDivider({ className = "" }: { className?: string }) {
  return (
    <div role="separator" className={`flex items-center justify-center gap-4 ${className}`}>
      <span className="h-px w-full max-w-28 bg-silver" />
      <Ornament viewBox="0 0 12 12" width={12} height={12}>
        <path d="M6 1L11 6L6 11L1 6Z" />
      </Ornament>
      <span className="h-px w-full max-w-28 bg-silver" />
    </div>
  );
}

/** 내용의 폭에 맞춰 늘어나는 오지 아치 틀 */
export function ArchFrame({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      <Ornament
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-0 h-28 w-full sm:h-36"
      >
        <path
          vectorEffect="non-scaling-stroke"
          d="M.1 100C.1 52 40 58 50 1C60 58 99.9 52 99.9 100"
        />
        <path
          vectorEffect="non-scaling-stroke"
          className="text-silver"
          stroke="currentColor"
          d="M1.5 100C1.5 58 41 64 50 12C59 64 98.5 58 98.5 100"
        />
      </Ornament>
      <div className="absolute inset-x-0 top-28 bottom-0 border border-t-0 border-brass sm:top-36" />
      <div className="absolute inset-x-[1.5%] top-28 bottom-1.5 border border-t-0 border-silver sm:top-36" />
      <div className="relative px-5 pt-24 pb-10 text-center sm:px-16 sm:pt-28 sm:pb-12">
        {children}
      </div>
    </div>
  );
}
