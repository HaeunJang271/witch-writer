export const DEFAULT_AUTHOR = "익명의 마녀";

/** 게시판은 DB의 boards에 있고 /admin에서 고친다. 이 목록은 stage8.sql을 실행하기 전에만 쓴다. */
export const DEFAULT_BOARDS = [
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

/** 게시판마다 고정할 수 있는 글 수. 실제 제한은 DB 함수 pin_post에 있다. */
export const MAX_PINS = 3;

export const LIMITS = {
  title: 100,
  content: 20000,
  comment: 1000,
  author: 30,
  bio: 100,
  board: 20,
  link: 300,
  tags: 10,
  tag: 20,
  search: 60,
  password: 8,
} as const;

export const PAGE_SIZE = 24;
