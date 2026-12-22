import type { Metadata } from "next";
import { Suspense } from "react";
import { ArchFrame } from "@/components/NouveauOrnaments";
import { SignupForm } from "@/components/SignupForm";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "회원가입" };

type Props = PageProps<"/signup">;

export default function SignupPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-lg pt-6 sm:pt-14">
      <ArchFrame>
        <h1 className="mb-8 font-title text-3xl">회원가입</h1>
        <Suspense fallback={<div className="min-h-96" />}>
          <Signup searchParams={searchParams} />
        </Suspense>
      </ArchFrame>
    </div>
  );
}

async function Signup({ searchParams }: Pick<Props, "searchParams">) {
  return <SignupForm next={safeNext((await searchParams).next)} />;
}
