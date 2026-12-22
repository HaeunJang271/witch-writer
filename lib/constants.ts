export const DEFAULT_AUTHOR = "익명의 마녀";

/** slug는 URL(?category=)에, label은 화면과 DB(posts.category)에 쓴다. */
export const CATEGORIES = [
  { slug: "diary", label: "일기·에세이" },
  { slug: "tarot", label: "타로·룬" },
  { slug: "herb", label: "허브·원석" },
  { slug: "ritual", label: "리추얼" },
  { slug: "spell", label: "스펠·시질" },
  { slug: "dream", label: "꿈·직관" },
  { slug: "archive", label: "자료·번역" },
  { slug: "free", label: "자유" },
] as const;

export const ALL_CATEGORY_LABEL = "전체";

export const LIMITS = {
  title: 100,
  content: 20000,
  comment: 1000,
  author: 30,
  bio: 100,
  link: 300,
  tags: 10,
  tag: 20,
  search: 60,
  password: 8,
} as const;

export const PAGE_SIZE = 24;
