import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ManagePost } from "@/components/ManagePost";
import { VineLine } from "@/components/NouveauOrnaments";
import { isUuid } from "@/lib/validation";

export const metadata: Metadata = {
  title: "내 글 관리",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/manage/[id]">;

/** 글은 여기서 조회하지 않는다. PIN이 맞을 때만 API가 돌려준다. */
export default function ManagePage({ params }: Props) {
  return (
    <div className="mx-auto max-w-2xl pt-12 sm:pt-16">
      <div className="mb-10 flex flex-col items-center text-center">
        <VineLine />
        <h1 className="mt-5 font-title text-3xl sm:text-4xl">내 글 관리</h1>
      </div>
      <Suspense fallback={<div className="min-h-72" />}>
        <Manage params={params} />
      </Suspense>
    </div>
  );
}

async function Manage({ params }: Pick<Props, "params">) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  return <ManagePost key={id} id={id} />;
}
