/** 화면과 서버가 함께 쓰는 이미지 규칙. */
export const IMAGE_BUCKET = "post-images";
export const MAX_IMAGES = 3;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

const FILE_NAME = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}\.(jpg|png|webp)$/;

/** 우리 버킷의 공개 URL이면 파일 이름을, 아니면 null을 돌려준다. */
export function imageNameFromUrl(url: unknown): string | null {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL?.replace(/\/+$/, "");
  if (!base || typeof url !== "string") return null;
  const prefix = `${base}/storage/v1/object/public/${IMAGE_BUCKET}/`;
  if (!url.startsWith(prefix)) return null;
  const name = url.slice(prefix.length);
  return FILE_NAME.test(name) ? name : null;
}
