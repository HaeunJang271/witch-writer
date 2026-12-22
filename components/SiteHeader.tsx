import Link from "next/link";
import { Suspense } from "react";
import { AccountNav } from "./AccountNav";
import { MobileMenu } from "./MobileMenu";
import { CrescentEmblem } from "./NouveauOrnaments";

/** 사이트 이름과 소개는 여기서만 바꾸면 된다. */
export const SITE = {
  name: "마법학교의 그리모어",
  /** 모바일 메뉴 바에 쓰는 짧은 이름 */
  short: "그리모어",
  latin: "SCHOLA MAGICA",
  intro: "배움과 기록, 직관과 실험의 문장들을 모으는 공개 아카이브",
} as const;

const navLink =
  "inline-flex min-h-11 items-center text-[0.9375rem] text-ash transition-colors hover:text-oxblood";
const menuLink =
  "flex min-h-13 w-full items-center border-b border-silver-soft text-left transition-colors hover:text-oxblood";

export function SiteHeader() {
  return (
    <header className="mx-auto w-full max-w-6xl px-4 pt-1 sm:px-8 md:pt-8">
      <div className="double-rule-b flex items-center justify-between py-1 md:hidden">
        <Link href="/" className="flex min-h-11 items-center gap-3 whitespace-nowrap">
          <span className="font-title text-xl">{SITE.short}</span>
          <span lang="la" className="font-display text-xs tracking-[0.2em] text-ash">
            {SITE.latin}
          </span>
        </Link>
        <MobileMenu>
          <Link href="/" className={menuLink}>
            서가 보기
          </Link>
          <Link href="/write" className={menuLink}>
            글 남기기
          </Link>
          <Suspense>
            <AccountNav className={menuLink} />
          </Suspense>
        </MobileMenu>
      </div>

      <div className="double-rule-t double-rule-b hidden grid-cols-[1fr_auto_1fr] items-center py-6 md:grid">
        <Link href="/" className="col-start-2 row-start-1 flex flex-col items-center text-center">
          <span lang="la" className="font-display text-sm tracking-[0.32em] text-ash [text-indent:0.32em]">
            {SITE.latin}
          </span>
          <CrescentEmblem className="my-1.5" />
          <span className="font-title text-4xl leading-tight tracking-wide">{SITE.name}</span>
        </Link>
        <nav aria-label="주 메뉴" className="contents">
          <div className="col-start-1 row-start-1 flex gap-5 justify-self-start">
            <Link href="/" className={navLink}>
              서가 보기
            </Link>
            <Link href="/write" className={navLink}>
              글 남기기
            </Link>
          </div>
          <div className="col-start-3 row-start-1 flex min-h-11 gap-5 justify-self-end">
            <Suspense>
              <AccountNav className={navLink} />
            </Suspense>
          </div>
        </nav>
      </div>
    </header>
  );
}
