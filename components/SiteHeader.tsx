import Link from "next/link";
import { CrescentEmblem } from "./NouveauOrnaments";

/** 사이트 이름과 소개는 여기서만 바꾸면 된다. */
export const SITE = {
  name: "마법학교의 그리모어",
  latin: "SCHOLA MAGICA",
  intro: "배움과 기록, 직관과 실험의 문장들을 모으는 공개 아카이브",
} as const;

const navLink =
  "inline-flex min-h-11 items-center text-[0.9375rem] text-ash transition-colors hover:text-oxblood";

export function SiteHeader() {
  return (
    <header className="mx-auto w-full max-w-6xl px-5 pt-5 sm:px-8 sm:pt-8">
      <div className="double-rule-t double-rule-b grid grid-cols-2 items-center py-4 sm:grid-cols-[1fr_auto_1fr] sm:py-6">
        <Link
          href="/"
          className="col-span-2 flex flex-col items-center text-center sm:col-span-1 sm:col-start-2 sm:row-start-1"
        >
          <span lang="la" className="font-display text-sm tracking-[0.32em] text-ash [text-indent:0.32em]">
            {SITE.latin}
          </span>
          <CrescentEmblem className="my-1.5" />
          <span className="font-title text-[1.75rem] leading-tight tracking-wide sm:text-4xl">
            {SITE.name}
          </span>
        </Link>
        <nav aria-label="주 메뉴" className="contents">
          <Link href="/" className={`${navLink} justify-self-start sm:col-start-1 sm:row-start-1`}>
            서가 보기
          </Link>
          <Link
            href="/write"
            className={`${navLink} justify-self-end sm:col-start-3 sm:row-start-1`}
          >
            글 남기기
          </Link>
        </nav>
      </div>
    </header>
  );
}
