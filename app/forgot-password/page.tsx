import type { Metadata } from "next";
import { Suspense } from "react";
import { ForgotPasswordForm } from "@/components/ForgotPasswordForm";
import { ArchFrame } from "@/components/NouveauOrnaments";

export const metadata: Metadata = { title: "비밀번호 재설정" };

type Props = PageProps<"/forgot-password">;

export default function ForgotPasswordPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-lg pt-6 sm:pt-14">
      <ArchFrame>
        <h1 className="mb-8 font-title text-3xl">비밀번호 재설정</h1>
        <Suspense>
          <ExpiredNotice searchParams={searchParams} />
        </Suspense>
        <ForgotPasswordForm />
      </ArchFrame>
    </div>
  );
}

async function ExpiredNotice({ searchParams }: Pick<Props, "searchParams">) {
  if ((await searchParams).notice !== "expired") return null;
  return (
    <p className="mb-7 border-y border-silver-soft py-4 text-[0.9375rem] text-ash">
      재설정 링크가 만료되었거나 이미 쓴 링크입니다. 메일을 다시 받아 주세요.
    </p>
  );
}
