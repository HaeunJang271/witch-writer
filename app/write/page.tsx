import type { Metadata } from "next";
import { VineLine } from "@/components/NouveauOrnaments";
import { WriteForm } from "@/components/WriteForm";

export const metadata: Metadata = { title: "글 남기기" };

export default function WritePage() {
  return (
    <div className="mx-auto max-w-2xl pt-12 sm:pt-16">
      <div className="mb-10 flex flex-col items-center text-center">
        <VineLine />
        <h1 className="mt-5 font-title text-3xl sm:text-4xl">글 남기기</h1>
        <p className="mt-3 text-ash">가입 없이 쓸 수 있습니다.</p>
      </div>
      <WriteForm />
    </div>
  );
}
