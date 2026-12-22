export type Post = {
  id: string;
  title: string;
  content: string;
  author_name: string;
  author_link: string | null;
  category: string;
  tags: string[] | null;
  image_urls: string[] | null;
  likes: number;
  created_at: string;
};

export type PostStatus = "pending" | "approved";

/** 작성자 본인에게 보여 주는 글 */
export type OwnPost = Post & { status: PostStatus };

/** 관리자 목록의 글. edited_at은 작성자가 고친 시각 */
export type AdminPost = OwnPost & { edited_at: string | null };

export type Profile = { nickname: string; bio: string | null; sns_link: string | null };

export type SortKey = "latest" | "likes";
