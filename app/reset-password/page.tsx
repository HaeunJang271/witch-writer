import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { ArchFrame } from "@/components/NouveauOrnaments";
import { ResetPasswordForm } from "@/components/ResetPasswordForm";
import { getUser } from "@/lib/supabase-server";

export const metadata: Metadata = {
  title: "새 비밀번호",
  robots: { index: false, follow: false },
};

/** 재설정 메일의 링크를 누르면 /auth/callback이 세션을 만든 뒤 여기로 보낸다. */
export default function ResetPasswordPage() {
  return (
    <div className="mx-auto max-w-lg pt-6 sm:pt-14">
      <ArchFrame>
        <h1 className="mb-8 font-title text-3xl">새 비밀번호</h1>
        <Suspense fallback={<div className="min-h-72" />}>
          <Reset />
        </Suspense>
      </ArchFrame>
    </div>
  );
}

async function Reset() {
  const user = await getUser();
  if (!user) redirect("/forgot-password?notice=expired");
  return <ResetPasswordForm email={user.email ?? ""} />;
}
