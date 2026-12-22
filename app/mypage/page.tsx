import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { MyPosts } from "@/components/MyPosts";
import { VineLine } from "@/components/NouveauOrnaments";
import { ProfileForm } from "@/components/ProfileForm";
import { isBlocked } from "@/lib/blocks";
import { getOwnPosts } from "@/lib/own-posts";
import { getProfile } from "@/lib/profile";
import { getUser } from "@/lib/supabase-server";

export const metadata: Metadata = {
  title: "내 서재",
  robots: { index: false, follow: false },
};

type Props = PageProps<"/mypage">;

export default function MyPage({ searchParams }: Props) {
  return (
    <div className="mx-auto max-w-4xl pt-8 sm:pt-16">
      <div className="mb-8 flex flex-col items-center text-center sm:mb-10">
        <VineLine />
        <h1 className="mt-5 font-title text-3xl sm:text-4xl">내 서재</h1>
      </div>
      <Suspense fallback={<div className="skeleton min-h-96" />}>
        <Library searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Library({ searchParams }: Pick<Props, "searchParams">) {
  const user = await getUser();
  if (!user) redirect("/login?next=/mypage");
  const [{ saved }, profile, posts, blocked] = await Promise.all([
    searchParams,
    getProfile(user),
    getOwnPosts(user.id),
    isBlocked(user.id),
  ]);

  return (
    <>
      {saved === "1" && (
        <p role="status" className="mb-10 border-y border-silver py-4 text-center">
          고친 글을 저장했습니다. 운영자가 숨긴 글이라 아직 공개되지 않습니다.
        </p>
      )}
      {blocked && (
        <p role="status" className="mb-10 border-y border-silver py-4 text-center">
          운영자가 이용을 제한해 글과 댓글을 쓰거나 고칠 수 없습니다. 이미 쓴 글은 지울 수 있습니다.
        </p>
      )}
      <section aria-labelledby="posts-heading">
        <h2 id="posts-heading" className="mb-5 font-title text-2xl">
          내가 쓴 글
        </h2>
        <MyPosts posts={posts} />
      </section>
      <section aria-labelledby="profile-heading" className="mt-16">
        <h2 id="profile-heading" className="font-title text-2xl">
          프로필
        </h2>
        <p className="mt-1 mb-6 text-sm text-ash">{user.email}</p>
        {blocked ? (
          <p className="text-ash">이용이 제한된 동안에는 프로필을 고칠 수 없습니다.</p>
        ) : (
          <ProfileForm profile={profile} />
        )}
      </section>
    </>
  );
}
