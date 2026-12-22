import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { fail, notConfigured } from "./api";
import { PUBLIC_COLUMNS } from "./posts";
import { clientIp, isLimited, refund } from "./rate-limit";
import { hashPin, safeEqual } from "./secrets";
import { getSupabaseAdmin } from "./supabase-admin";
import type { ManagedPost } from "./types";
import { isPin, isUuid } from "./validation";

const HOUR = 60 * 60_000;

type Result =
  | { ok: true; supabase: SupabaseClient; post: ManagedPost }
  | { ok: false; response: Response };

const stop = (response: Response): Result => ({ ok: false, response });

/**
 * 글 id와 PIN이 맞으면 글을 돌려준다. 승인 대기 글도 포함한다.
 * 조회·수정·삭제가 같은 시도 횟수를 나눠 쓴다.
 */
export async function openWithPin(request: Request, id: string, pin: unknown): Promise<Result> {
  if (!isUuid(id)) return stop(fail(404, "글을 찾을 수 없습니다."));
  if (!isPin(pin)) return stop(fail(400, "숫자 4자리를 적어 주세요."));

  const supabase = getSupabaseAdmin();
  if (!supabase) return stop(notConfigured());

  // PIN은 1만 가지뿐이라 시도 횟수를 막지 않으면 금방 뚫린다.
  // 동시에 몰리는 요청도 막도록 먼저 세고, PIN이 맞으면 되돌린다.
  const byIp = `pin:${id.toLowerCase()}:${clientIp(request)}`;
  const byPost = `pin:${id.toLowerCase()}`;
  if (isLimited(byIp, 5, HOUR / 6) || isLimited(byPost, 30, HOUR))
    return stop(fail(429, "시도 횟수가 많습니다. 잠시 후 다시 시도해 주세요."));

  const { data, error } = await supabase
    .from("posts")
    .select(`${PUBLIC_COLUMNS}, status, delete_pin_hash`)
    .eq("id", id)
    .maybeSingle();
  if (error) {
    console.error("[openWithPin]", error.message);
    return stop(fail(500, "글을 확인하지 못했습니다. 잠시 후 다시 시도해 주세요."));
  }
  if (!data) return stop(fail(404, "이미 삭제되었거나 없는 글입니다."));

  const { delete_pin_hash, ...post } = data;
  // 해시는 저장된 id(소문자)로 만들었으므로 주소의 표기 대신 post.id를 쓴다.
  if (!safeEqual(delete_pin_hash, hashPin(post.id, pin)))
    return stop(fail(403, "PIN이 맞지 않습니다."));

  refund(byIp);
  refund(byPost);
  return { ok: true, supabase, post: post as ManagedPost };
}
