import { randomUUID } from "node:crypto";
import { fail, notConfigured, readJson } from "@/lib/api";
import { notifyPending } from "@/lib/push";
import { clientIp, isLimited } from "@/lib/rate-limit";
import { hashPin } from "@/lib/secrets";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { validatePost } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await readJson(request);
  if (!body) return fail(400, "요청 형식이 올바르지 않습니다.");

  const result = validatePost(body);
  if (!result.ok)
    return fail(400, "입력한 내용을 확인해 주세요.", { errors: result.errors });

  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();

  if (isLimited(`create:${clientIp(request)}`, 5, 60_000))
    return fail(429, "글을 너무 자주 올리고 있습니다. 잠시 후 다시 시도해 주세요.");

  const { pin, ...post } = result.value;
  const id = randomUUID();
  // 사전 승인제: 요청에 어떤 status가 들어와도 항상 승인 대기로 저장한다.
  const status = "pending";
  const { error } = await supabase
    .from("posts")
    .insert({ id, ...post, delete_pin_hash: hashPin(id, pin), status });

  if (error) {
    console.error("[POST /api/posts]", error.message);
    return fail(500, "글을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  notifyPending({
    id,
    title: post.title,
    authorName: post.author_name,
    category: post.category,
  });
  return Response.json({ id, status }, { status: 201 });
}
