import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { CommentSection } from "@/components/CommentSection";
import { PostActions } from "@/components/PostActions";
import { PostArticle } from "@/components/PostArticle";
import { SITE } from "@/components/SiteHeader";
import { PostSkeleton } from "@/components/Skeletons";
import { getBoards } from "@/lib/boards";
import { excerpt } from "@/lib/format";
import { getOwnPost } from "@/lib/own-posts";
import { getPost } from "@/lib/posts";
import { getUser } from "@/lib/supabase-server";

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

async function isMine(id: string): Promise<boolean> {
  const user = await getUser();
  if (!user) return false;
  try {
    return Boolean(await getOwnPost(user.id, id));
  } catch (error) {
    // 확인하지 못해도 글은 읽을 수 있게 한다.
    console.error("[isMine]", error instanceof Error ? error.message : error);
    return false;
  }
}

/** 글에서 게시판으로 가는 링크용. 확인하지 못해도 글은 읽을 수 있게 한다. */
async function boardSlugs(): Promise<Map<string, string>> {
  await connection(); // try 안에서 부르면 미리 렌더링을 멈추는 신호까지 오류로 잡는다.
  try {
    return new Map((await getBoards()).boards.map((board) => [board.label, board.slug]));
  } catch (error) {
    console.error("[boardSlugs]", error instanceof Error ? error.message : error);
    return new Map();
  }
}

async function PostView({ params }: Pick<Props, "params">) {
  const { id } = await params;
  const [post, mine, slugs] = await Promise.all([getPost(id), isMine(id), boardSlugs()]);
  if (!post) notFound();
  return (
    <PostArticle post={post} boardSlug={slugs.get(post.category)}>
      <PostActions id={post.id} title={post.title} likes={post.likes} mine={mine} />
      <Suspense fallback={<div className="skeleton mt-10 min-h-40" />}>
        <CommentSection postId={post.id} />
      </Suspense>
    </PostArticle>
  );
}
