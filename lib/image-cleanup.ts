import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { IMAGE_BUCKET, imageNameFromUrl } from "./images";

/**
 * 글을 지운 뒤 Storage의 이미지도 지운다.
 * 공개 URL은 누구나 자기 글에 넣을 수 있으므로, 다른 글이 쓰는 이미지는 남긴다.
 * 실패해도 글 삭제는 이미 끝났으니 기록만 남긴다.
 */
export async function removeUnusedImages(
  supabase: SupabaseClient,
  urls: string[] | null,
): Promise<void> {
  if (!urls?.length) return;
  const { data, error } = await supabase
    .from("posts")
    .select("image_urls")
    .overlaps("image_urls", urls);
  if (error) {
    console.error("[removeUnusedImages]", error.message);
    return;
  }
  const inUse = new Set(data.flatMap((post) => post.image_urls ?? []));
  const names = urls
    .filter((url) => !inUse.has(url))
    .map(imageNameFromUrl)
    .filter((name) => name !== null);
  if (names.length === 0) return;
  const { error: removeError } = await supabase.storage.from(IMAGE_BUCKET).remove(names);
  if (removeError) console.error("[removeUnusedImages]", removeError.message, names);
}
