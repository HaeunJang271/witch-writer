import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ManageLink } from "@/components/ManageLink";
import { ArchFrame, VineLine } from "@/components/NouveauOrnaments";
import { isUuid } from "@/lib/validation";

export const metadata: Metadata = {
  title: "접수 완료",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/write/done">;

export default function WriteDonePage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-3xl pt-10 sm:pt-14">
      <ArchFrame>
        <VineLine className="mx-auto max-w-full" />
        <h1 className="mt-6 font-title text-[1.75rem] leading-snug sm:text-4xl">
          기록이 서가에 접수되었습니다
        </h1>
        <p className="mx-auto mt-5 max-w-md text-ash">
          운영자 검수 후 공개 목록에 올라갑니다. 수정·삭제가 필요할 때를 위해 아래 관리 링크와
          작성 시 입력한 4자리 PIN을 보관해 주세요.
        </p>
        <Suspense fallback={<div className="min-h-48" />}>
          <OwnLink searchParams={searchParams} />
        </Suspense>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href="/" className="btn btn-solid">
            목록으로 돌아가기
          </Link>
          <Link href="/write" className="btn btn-line">
            다른 글 남기기
          </Link>
        </div>
      </ArchFrame>
    </div>
  );
}

async function OwnLink({ searchParams }: Pick<Props, "searchParams">) {
  const { id } = await searchParams;
  return isUuid(id) ? <ManageLink id={id} /> : null;
}
