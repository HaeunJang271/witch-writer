import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { VineLine } from "@/components/NouveauOrnaments";
import { WriteForm } from "@/components/WriteForm";
import { getOwnPost } from "@/lib/own-posts";
import { getProfile } from "@/lib/profile";
import { getUser } from "@/lib/supabase-server";

export const metadata: Metadata = {
  title: "글 수정",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/posts/[id]/edit">;

export default function EditPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-2xl pt-8 sm:pt-16">
      <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
        <VineLine />
        <h1 className="mt-5 font-title text-3xl sm:text-4xl">글 수정</h1>
      </div>
      <Suspense fallback={<div className="skeleton min-h-96" />}>
        <Edit params={params} />
      </Suspense>
    </div>
  );
}

async function Edit({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const user = await getUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(`/posts/${id}/edit`)}`);
  const post = await getOwnPost(user.id, id);
  if (!post) notFound();
  return <WriteForm key={post.id} profile={await getProfile(user)} post={post} />;
}
