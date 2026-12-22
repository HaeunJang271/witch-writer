import { denied, isAdmin } from "@/lib/admin-auth";
import { fail, notConfigured, readJson } from "@/lib/api";
import { isMissingColumn } from "@/lib/blocks";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { isUuid } from "@/lib/validation";

/** 관리자용 회원 차단 API. GET 차단한 회원 목록, PATCH { "id": ..., "blocked": true | false } */

function failed({ code, message }: { code: string; message: string }) {
  console.error("[/api/admin/users]", message);
  return isMissingColumn(code)
    ? fail(503, "Supabase SQL Editor에서 supabase/stage7.sql을 먼저 실행해 주세요.")
    : fail(500, "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.");
}

export async function GET(request: Request) {
  if (!isAdmin(request)) return denied();
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, nickname, blocked_at")
    .not("blocked_at", "is", null)
    .order("blocked_at", { ascending: false })
    .order("id");
  return error ? failed(error) : Response.json({ users: data });
}

export async function PATCH(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  if (!isUuid(body?.id)) return fail(400, "회원 id가 올바르지 않습니다.");
  if (typeof body.blocked !== "boolean") return fail(400, "blocked 값이 올바르지 않습니다.");
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const { data, error } = await supabase
    .from("profiles")
    .update({ blocked_at: body.blocked ? new Date().toISOString() : null })
    .eq("id", body.id)
    .select("id, nickname, blocked_at");
  if (error) return failed(error);
  return data.length ? Response.json(data[0]) : fail(404, "회원을 찾을 수 없습니다.");
}
