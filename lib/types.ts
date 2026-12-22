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

/** approved: 공개 중, pending: 운영자가 숨김 */
export type PostStatus = "pending" | "approved";

/** 작성자 본인에게 보여 주는 글 */
export type OwnPost = Post & { status: PostStatus };

/** 관리자 목록의 글. edited_at은 작성자가 고친 시각, author_id는 탈퇴한 회원이면 null */
export type AdminPost = OwnPost & { edited_at: string | null; author_id: string | null };

/** mine: 지금 보는 사람이 쓴 댓글, by_author: 이 글을 쓴 사람의 댓글 */
export type Comment = {
  id: string;
  author_name: string;
  content: string;
  created_at: string;
  mine: boolean;
  by_author: boolean;
};

export type AdminComment = Omit<Comment, "mine" | "by_author"> & {
  post_id: string;
  author_id: string | null;
  posts: { title: string } | null;
};

export type BlockedUser = { id: string; nickname: string; blocked_at: string };

export type Profile = { nickname: string; bio: string | null; sns_link: string | null };

export type SortKey = "latest" | "likes";
