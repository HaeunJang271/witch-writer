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
  /** 목록에서 맨 위에 고정된 글 */
  pinned?: boolean;
};

/** slug는 주소(?category=)에, label은 화면과 posts.category에 쓴다. parent_id가 있으면 세부 게시판이다. */
export type Board = { id: string; slug: string; label: string; parent_id: string | null };

export type AdminBoardRow = Board & { post_count: number };

/** approved: 공개 중, pending: 운영자가 숨김 */
export type PostStatus = "pending" | "approved";

/** 작성자 본인에게 보여 주는 글 */
export type OwnPost = Post & { status: PostStatus };

/** 관리자 목록의 글. edited_at은 작성자가 고친 시각, author_id는 탈퇴한 회원이면 null */
export type AdminPost = OwnPost & {
  edited_at: string | null;
  author_id: string | null;
  /** stage8.sql을 실행하기 전에는 없다. */
  pinned_at?: string | null;
};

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
