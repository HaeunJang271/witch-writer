import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { BlockedNotice } from "@/components/BlockedNotice";
import { VineLine } from "@/components/NouveauOrnaments";
import { WriteForm } from "@/components/WriteForm";
import { isBlocked } from "@/lib/blocks";
import { getBoards } from "@/lib/boards";
import { getProfile } from "@/lib/profile";
import { getUser } from "@/lib/supabase-server";

export const metadata: Metadata = { title: "글 남기기" };

export default function WritePage() {
  return (
    <div className="mx-auto max-w-2xl pt-8 sm:pt-16">
      <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
        <VineLine />
        <h1 className="mt-5 font-title text-3xl sm:text-4xl">글 남기기</h1>
      </div>
      <Suspense fallback={<div className="skeleton min-h-96" />}>
        <Write />
      </Suspense>
    </div>
  );
}

async function Write() {
  const user = await getUser();
  if (!user) redirect("/login?next=/write");
  if (await isBlocked(user.id)) return <BlockedNotice />;
  const [profile, { boards }] = await Promise.all([getProfile(user), getBoards()]);
  return <WriteForm profile={profile} boards={boards} />;
}
