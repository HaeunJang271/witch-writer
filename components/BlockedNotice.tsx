import Link from "next/link";
import { Notice } from "./Notice";

/** 차단된 회원에게 글쓰기 화면 대신 보여 준다. */
export function BlockedNotice() {
  return (
    <Notice title="이용이 제한된 계정입니다">
      <p>운영자가 이용을 제한해 글과 댓글을 쓰거나 고칠 수 없습니다. 이미 쓴 글은 내 서재에서 지울 수 있습니다.</p>
      <Link href="/mypage" className="btn btn-line">
        내 서재로 가기
      </Link>
    </Notice>
  );
}
