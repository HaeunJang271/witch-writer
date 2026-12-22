"use client";

import { Link2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

/** 접수 완료 화면에서 작성자에게 주는 관리 링크 */
export function ManageLink({ id }: { id: string }) {
  const [message, setMessage] = useState("");
  const path = `/manage/${id}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(location.origin + path);
      setMessage("관리 링크를 복사했습니다.");
    } catch {
      setMessage("복사하지 못했습니다. ‘내 글 관리’를 열어 주소창의 주소를 복사해 주세요.");
    }
  }

  return (
    <div className="mx-auto mt-8 max-w-md border-y border-silver-soft py-6">
      <p className="text-[0.9375rem] text-ash">
        공개되기 전에는 이 링크로만 글을 열 수 있습니다. 화면을 떠나기 전에 복사해 두세요.
      </p>
      <div className="mt-4 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={copy} className="btn btn-line">
          <Link2 size={17} strokeWidth={1.25} aria-hidden="true" />
          관리 링크 복사
        </button>
        <Link href={path} className="btn btn-line">
          내 글 관리
        </Link>
      </div>
      <p role="status" className="text-sm text-ash not-empty:mt-3">
        {message}
      </p>
    </div>
  );
}
