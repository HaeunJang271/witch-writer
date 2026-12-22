import { denied, isAdmin } from "@/lib/admin-auth";
import { fail, notConfigured, readJson } from "@/lib/api";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

/** 관리자 기기의 푸시 구독. 두 요청 모두 x-admin-secret 헤더가 필요하다. */
function isEndpoint(value: unknown): value is string {
  if (typeof value !== "string" || value.length > 2000) return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

const isKey = (value: unknown): value is string =>
  typeof value === "string" && /^[A-Za-z0-9_-]{16,200}={0,2}$/.test(value);

function failed(message: string) {
  console.error("[/api/admin/push/subscribe]", message);
  return fail(500, "알림 설정을 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.");
}

export async function POST(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  const keys = body?.keys as { p256dh?: unknown; auth?: unknown } | null | undefined;
  const { endpoint } = body ?? {};
  const p256dh = keys?.p256dh;
  const auth = keys?.auth;
  if (!isEndpoint(endpoint) || !isKey(p256dh) || !isKey(auth))
    return fail(400, "구독 정보가 올바르지 않습니다.");

  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const { error } = await supabase
    .from("push_subscriptions")
    .upsert({ endpoint, p256dh, auth }, { onConflict: "endpoint" });
  return error ? failed(error.message) : Response.json({ ok: true });
}

export async function DELETE(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  if (!isEndpoint(body?.endpoint)) return fail(400, "구독 정보가 올바르지 않습니다.");

  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const { error } = await supabase
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", body.endpoint);
  return error ? failed(error.message) : Response.json({ ok: true });
}
