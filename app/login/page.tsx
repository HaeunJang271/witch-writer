import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/LoginForm";
import { ArchFrame } from "@/components/NouveauOrnaments";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = { title: "로그인" };

type Props = PageProps<"/login">;

export default function LoginPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-lg pt-6 sm:pt-14">
      <ArchFrame>
        <h1 className="mb-8 font-title text-3xl">로그인</h1>
        <Suspense fallback={<div className="min-h-80" />}>
          <Login searchParams={searchParams} />
        </Suspense>
      </ArchFrame>
    </div>
  );
}

async function Login({ searchParams }: Pick<Props, "searchParams">) {
  const { next, notice } = await searchParams;
  return (
    <>
      {notice === "link" && (
        <p className="mb-7 border-y border-silver-soft py-4 text-[0.9375rem] text-ash">
          이 링크로는 바로 로그인하지 못했습니다. 이메일 확인은 끝났을 수 있으니 로그인해 보세요.
          비밀번호를 바꾸던 중이었다면{" "}
          <Link href="/forgot-password" className="link-inline">
            재설정 메일
          </Link>
          을 다시 받아, 메일을 요청한 브라우저에서 열어 주세요.
        </p>
      )}
      <LoginForm next={safeNext(next)} />
    </>
  );
}
