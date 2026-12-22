import type { Metadata } from "next";
import { AdminBoard } from "@/components/AdminBoard";
import { VineLine } from "@/components/NouveauOrnaments";

export const metadata: Metadata = {
  title: "글 관리",
  // 홈 화면에 추가하면 관리 화면에서 시작한다. iPhone 앱에는 주소창이 없다.
  manifest: "/admin.webmanifest",
  appleWebApp: { capable: true, title: "그리모어 관리", statusBarStyle: "default" },
  robots: { index: false, follow: false },
};

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-4xl pt-8 sm:pt-16">
      <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
        <VineLine />
        <h1 className="mt-5 font-title text-3xl sm:text-4xl">글 관리</h1>
      </div>
      <AdminBoard />
    </div>
  );
}
