"use client";

import { Notice } from "@/components/Notice";

export default function ErrorPage() {
  return (
    <div className="pt-14">
      <Notice as="h1" title="페이지를 열지 못했습니다">
        <p>잠시 후 다시 시도해 주세요.</p>
        <button type="button" onClick={() => location.reload()} className="btn btn-line text-ink">
          다시 불러오기
        </button>
      </Notice>
    </div>
  );
}
