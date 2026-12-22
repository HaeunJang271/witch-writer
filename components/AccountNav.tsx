import Link from "next/link";
import { getUser } from "@/lib/supabase-server";
import { LogoutButton } from "./LogoutButton";

export async function AccountNav({ className }: { className: string }) {
  const user = await getUser();
  return user ? (
    <>
      <Link href="/mypage" className={className}>
        내 서재
      </Link>
      <LogoutButton className={className} />
    </>
  ) : (
    <>
      <Link href="/login" className={className}>
        로그인
      </Link>
      <Link href="/signup" className={className}>
        회원가입
      </Link>
    </>
  );
}
