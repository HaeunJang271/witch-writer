import Link from "next/link";
import { Notice } from "@/components/Notice";

export default function NotFound() {
  return (
    <div className="pt-14">
      <Notice as="h1" title="이 자리에는 글이 없습니다">
        <p>삭제되었거나 주소가 잘못된 글입니다.</p>
        <Link href="/" className="btn btn-line text-ink">
          서가로 돌아가기
        </Link>
      </Notice>
    </div>
  );
}
