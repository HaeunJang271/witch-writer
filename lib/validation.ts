import { ALL_CATEGORY_LABEL, DEFAULT_AUTHOR, LIMITS } from "./constants";
import type { Board, Profile } from "./types";
import { imageNameFromUrl, MAX_IMAGES } from "./images";

/** 작성 폼과 POST /api/posts가 함께 쓰는 검증. */
export type PostField =
  | "title"
  | "category"
  | "author_link"
  | "tags"
  | "content"
  | "image_urls";

export type FieldErrors = Partial<Record<PostField, string>>;

export type PostInput = {
  title: string;
  category: string;
  author_name: string;
  author_link: string | null;
  tags: string[];
  content: string;
  image_urls: string[];
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: unknown): value is string =>
  typeof value === "string" && UUID.test(value);

export const isEmail = (value: string) => /^\S+@\S+\.\S+$/.test(value);

// Postgres TEXT는 NUL 문자를 저장하지 못한다.
const text = (value: unknown) =>
  typeof value === "string" ? value.replaceAll("\0", "") : "";

function parseTags(raw: string): string[] {
  const tags = raw
    .split(",")
    .map((tag) => tag.trim().replace(/^#+/, "").replace(/[%*"\\{}]/g, "").trim())
    .filter(Boolean);
  return [...new Set(tags)];
}

function isHttpUrl(value: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

const LINK_FORMAT = "http:// 또는 https://로 시작하는 주소를 적어 주세요.";
const LINK_LENGTH = `링크는 ${LIMITS.link}자까지 쓸 수 있습니다.`;

/** 작성자 이름은 요청 값이 아니라 항상 profile의 닉네임이다. 링크는 보내지 않았을 때만 profile 값을 쓴다. */
export function validatePost(
  body: Record<string, unknown>,
  boards: Board[],
  profile?: Profile,
): { ok: true; value: PostInput } | { ok: false; errors: FieldErrors } {
  const title = text(body.title).trim();
  const category = text(body.category);
  const link = text(body.author_link ?? profile?.sns_link).trim();
  const tags = parseTags(text(body.tags));
  const content = text(body.content).replace(/\r\n?/g, "\n").trim();
  const images: unknown[] = Array.isArray(body.image_urls) ? body.image_urls : [];
  const errors: FieldErrors = {};

  if (!title) errors.title = "제목을 적어 주세요.";
  else if (title.length > LIMITS.title)
    errors.title = `제목은 ${LIMITS.title}자까지 쓸 수 있습니다.`;

  if (!boards.some((board) => board.label === category))
    errors.category = "게시판을 골라 주세요.";

  if (link && !isHttpUrl(link))
    errors.author_link = LINK_FORMAT;
  else if (link.length > LIMITS.link) errors.author_link = LINK_LENGTH;

  if (tags.length > LIMITS.tags)
    errors.tags = `태그는 ${LIMITS.tags}개까지 달 수 있습니다.`;
  else if (tags.some((tag) => tag.length > LIMITS.tag))
    errors.tags = `태그 하나는 ${LIMITS.tag}자까지 쓸 수 있습니다.`;

  if (!content) errors.content = "본문을 적어 주세요.";
  else if (content.length > LIMITS.content)
    errors.content = `본문은 ${LIMITS.content.toLocaleString("ko-KR")}자까지 쓸 수 있습니다.`;

  if (images.length > MAX_IMAGES)
    errors.image_urls = `이미지는 ${MAX_IMAGES}장까지 올릴 수 있습니다.`;
  else if (!images.every(imageNameFromUrl))
    errors.image_urls = "이미지 주소가 올바르지 않습니다. 이미지를 다시 골라 주세요.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return {
    ok: true,
    value: {
      title,
      category,
      author_name: profile?.nickname || DEFAULT_AUTHOR,
      author_link: link || null,
      tags,
      content,
      image_urls: [...new Set(images as string[])],
    },
  };
}

/** 댓글 폼과 API가 함께 쓴다. */
export function validateComment(
  raw: unknown,
): { ok: true; value: string } | { ok: false; error: string } {
  const value = text(raw).replace(/\r\n?/g, "\n").trim();
  if (!value) return { ok: false, error: "댓글을 적어 주세요." };
  if (value.length > LIMITS.comment)
    return {
      ok: false,
      error: `댓글은 ${LIMITS.comment.toLocaleString("ko-KR")}자까지 쓸 수 있습니다.`,
    };
  return { ok: true, value };
}

/** 게시판 이름. 관리 화면과 API가 함께 쓴다. */
export function validateBoardLabel(
  raw: unknown,
): { ok: true; value: string } | { ok: false; error: string } {
  const value = text(raw).replace(/\s+/g, " ").trim();
  if (!value) return { ok: false, error: "게시판 이름을 적어 주세요." };
  if (value.length > LIMITS.board)
    return { ok: false, error: `게시판 이름은 ${LIMITS.board}자까지 쓸 수 있습니다.` };
  // 조회 조건의 인용부호를 깨는 문자는 받지 않는다.
  if (/["\\]/.test(value))
    return { ok: false, error: '게시판 이름에 "와 \\는 쓸 수 없습니다.' };
  if (value === ALL_CATEGORY_LABEL)
    return { ok: false, error: `‘${ALL_CATEGORY_LABEL}’는 모든 글을 보는 탭의 이름입니다.` };
  return { ok: true, value };
}

export type ProfileErrors = Partial<Record<keyof Profile, string>>;

/** 회원가입, 프로필 수정, 서버가 함께 쓴다. */
export function validateProfile(
  body: Record<string, unknown>,
): { ok: true; value: Profile } | { ok: false; errors: ProfileErrors } {
  const nickname = text(body.nickname).trim();
  const bio = text(body.bio).replace(/\s+/g, " ").trim();
  const link = text(body.sns_link).trim();
  const errors: ProfileErrors = {};

  if (!nickname) errors.nickname = "닉네임을 적어 주세요.";
  else if (nickname.length > LIMITS.author)
    errors.nickname = `닉네임은 ${LIMITS.author}자까지 쓸 수 있습니다.`;
  if (bio.length > LIMITS.bio)
    errors.bio = `한 줄 소개는 ${LIMITS.bio}자까지 쓸 수 있습니다.`;
  if (link && !isHttpUrl(link)) errors.sns_link = LINK_FORMAT;
  else if (link.length > LIMITS.link) errors.sns_link = LINK_LENGTH;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { nickname, bio: bio || null, sns_link: link || null } };
}
