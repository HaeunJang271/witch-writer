import type { Metadata } from "next";
import Link from "next/link";
import { ArchFrame, VineLine } from "@/components/NouveauOrnaments";

export const metadata: Metadata = {
  title: "접수 완료",
  robots: { index: false, follow: false },
};

export default function WriteDonePage() {
  return (
    <div className="mx-auto max-w-3xl pt-6 sm:pt-14">
      <ArchFrame>
        <VineLine className="mx-auto" />
        <h1 className="mt-6 font-title text-2xl leading-snug sm:text-4xl">
          기록이 서가에 접수되었습니다
        </h1>
        <p className="mx-auto mt-5 max-w-md text-ash">
          운영자 검수 후 공개 목록에 올라갑니다. 진행 상태 확인과 수정·삭제는{" "}
          <Link href="/mypage" className="link-inline">
            내 서재
          </Link>
          에서 할 수 있습니다.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-solid w-full sm:w-auto">
            목록으로 돌아가기
          </Link>
          <Link href="/write" className="btn btn-line w-full sm:w-auto">
            다른 글 남기기
          </Link>
        </div>
      </ArchFrame>
    </div>
  );
}
