import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import type { BoardList } from "./boards";
import { LIMITS, MAX_PINS, PAGE_SIZE } from "./constants";
import { getSupabase } from "./supabase";
import type { Board, Post, SortKey } from "./types";
import { isUuid } from "./validation";

/** 공개해도 되는 컬럼만. delete_pin_hash는 절대 추가하지 말 것. */
export const PUBLIC_COLUMNS =
  "id, title, content, author_name, author_link, category, tags, image_urls, likes, created_at";

export type FeedFilter = {
  category: string | null;
  q: string;
  sort: SortKey;
  page: number;
};

type SearchParams = Record<string, string | string[] | undefined>;

export function parseFeedFilter(params: SearchParams, boards: Board[]): FeedFilter {
  const one = (key: string) => {
    const value = params[key];
    return (Array.isArray(value) ? value[0] : value) ?? "";
  };
  const slug = one("category");
  const page = Number.parseInt(one("page"), 10);
  return {
    category: boards.some((board) => board.slug === slug) ? slug : null,
    q: one("q").trim().slice(0, LIMITS.search),
    sort: one("sort") === "likes" ? "likes" : "latest",
    page: page > 1 ? Math.min(page, 40) : 1,
  };
}

export type FeedResult =
  | { status: "ok"; posts: Post[]; hasMore: boolean }
  | { status: "unconfigured" }
  | { status: "error" };

export async function getFeed(
  filter: FeedFilter,
  { boards, ready }: BoardList,
): Promise<FeedResult> {
  const supabase = getSupabase();
  if (!supabase) return { status: "unconfigured" };
  await connection(); // 미리 렌더링할 때는 조회하지 않는다.

  let query = supabase
    .from("posts")
    .select(PUBLIC_COLUMNS)
    .eq("status", "approved");

  const board = boards.find((b) => b.slug === filter.category);
  // 게시판을 고르면 그 안의 세부 게시판 글도 함께 보여 준다.
  if (board)
    query = query.in(
      "category",
      boards.filter((b) => b.id === board.id || b.parent_id === board.id).map((b) => b.label),
    );

  // 와일드카드와 PostgREST 인용부호를 깨는 문자는 공백으로 바꾼다.
  const term = filter.q.replace(/[%*"\\{}]/g, " ").trim();
  if (filter.q && !term) return { status: "ok", posts: [], hasMore: false };
  if (term) {
    const tag = term.replace(/^#/, "").trim();
    const conditions = [`title.ilike."%${term}%"`, `content.ilike."%${term}%"`];
    if (tag) conditions.push(`tags.cs."{\\"${tag}\\"}"`);
    query = query.or(conditions.join(","));
  }

  // 고정한 글은 그 게시판을 볼 때만 맨 위에 둔다. 전체 목록과 검색 결과에서는 제자리에 나온다.
  let pinned: Post[] = [];
  if (board && ready && !term) {
    const { data, error } = await supabase
      .from("posts")
      .select(PUBLIC_COLUMNS)
      .eq("status", "approved")
      .eq("category", board.label)
      .not("pinned_at", "is", null)
      .order("pinned_at", { ascending: false })
      .limit(MAX_PINS);
    if (error) {
      console.error("[getFeed]", error.message);
      return { status: "error" };
    }
    pinned = (data as Post[]).map((post) => ({ ...post, pinned: true }));
    if (pinned.length > 0)
      query = query.not("id", "in", `(${pinned.map((post) => post.id).join(",")})`);
  }

  if (filter.sort === "likes") query = query.order("likes", { ascending: false });

  const size = filter.page * PAGE_SIZE;
  const { data, error } = await query
    .order("created_at", { ascending: false })
    .order("id")
    .range(0, size);

  if (error) {
    console.error("[getFeed]", error.message);
    return { status: "error" };
  }
  const posts = data as Post[];
  return { status: "ok", posts: [...pinned, ...posts.slice(0, size)], hasMore: posts.length > size };
}

/** 승인된 글 하나. 없으면 null, 조회 자체가 실패하면 throw. */
export const getPost = cache(async (id: string): Promise<Post | null> => {
  if (!isUuid(id)) return null;
  const supabase = getSupabase();
  if (!supabase) return null;
  await connection();
  const { data, error } = await supabase
    .from("posts")
    .select(PUBLIC_COLUMNS)
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();
  if (error) throw new Error(`글을 불러오지 못했습니다: ${error.message}`);
  return data as Post | null;
});
