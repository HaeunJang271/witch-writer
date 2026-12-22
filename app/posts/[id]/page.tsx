import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PostActions } from "@/components/PostActions";
import { PostArticle } from "@/components/PostArticle";
import { SITE } from "@/components/SiteHeader";
import { PostSkeleton } from "@/components/Skeletons";
import { excerpt } from "@/lib/format";
import { getPost } from "@/lib/posts";

type Props = PageProps<"/posts/[id]">;

/** 카카오톡·틱톡·X 링크 미리보기 */
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).id);
  if (!post) return { title: "없는 글" };
  const { title } = post;
  const description = excerpt(post.content);
  const images = post.image_urls?.slice(0, 1).map((url) => ({ url, alt: title }));
  return {
    title,
    description,
    openGraph: {
      type: "article",
      locale: "ko_KR",
      siteName: SITE.name,
      title,
      description,
      publishedTime: post.created_at,
      authors: [post.author_name],
      images,
    },
    twitter: {
      card: images?.length ? "summary_large_image" : "summary",
      title,
      description,
      images,
    },
  };
}

export default function PostPage({ params }: Props) {
  return (
    <Suspense fallback={<PostSkeleton />}>
      <PostView params={params} />
    </Suspense>
  );
}

async function PostView({ params }: Pick<Props, "params">) {
  const post = await getPost((await params).id);
  if (!post) notFound();
  return (
    <PostArticle post={post}>
      <PostActions id={post.id} likes={post.likes} />
    </PostArticle>
  );
}
