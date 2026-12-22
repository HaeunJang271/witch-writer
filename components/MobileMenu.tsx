"use client";

import { Menu, X } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Modal } from "./Modal";

const iconButton = "grid size-11 place-items-center transition-colors hover:text-oxblood";

/** 모바일 메뉴 서랍. children에는 메뉴 링크가 들어간다. */
export function MobileMenu({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <>
      <button
        type="button"
        aria-label="메뉴 열기"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(true)}
        className={`${iconButton} -mr-2.5`}
      >
        <Menu size={24} strokeWidth={1.25} />
      </button>
      {open && (
        <Modal
          aria-label="메뉴"
          onClose={close}
          className="drawer my-0 mr-0 ml-auto h-dvh max-h-none w-72 max-w-[85vw] overflow-y-auto overscroll-contain border-l border-silver bg-alabaster text-ink backdrop:bg-ink/40"
        >
          <div className="min-h-full pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)]">
            <div className="p-4">
              <div className="double-rule-b flex items-center justify-between pb-1.5">
                <span className="font-title text-lg">메뉴</span>
                <button
                  type="button"
                  aria-label="메뉴 닫기"
                  onClick={close}
                  className={`${iconButton} -mr-2.5`}
                >
                  <X size={22} strokeWidth={1.25} />
                </button>
              </div>
              {/* 헤더는 화면을 옮겨도 남으므로 링크를 누르면 직접 닫는다. */}
              <nav
                aria-label="주 메뉴"
                onClick={(event) => {
                  if ((event.target as Element).closest("a")) close();
                }}
              >
                {children}
              </nav>
            </div>
          </div>
        </Modal>
      )}
    </>
  );
}
