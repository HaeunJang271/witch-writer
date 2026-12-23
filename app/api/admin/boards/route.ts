import { randomUUID } from "node:crypto";
import { denied, isAdmin } from "@/lib/admin-auth";
import { fail, notConfigured, readJson } from "@/lib/api";
import { inTreeOrder, isMissingTable } from "@/lib/boards";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import type { Board } from "@/lib/types";
import { isUuid, validateBoardLabel } from "@/lib/validation";

/**
 * 관리자용 게시판 API.
 *   GET    게시판과 글 수(숨긴 글 포함)
 *   POST   { "label": ..., "parent_id"?: ... }        추가. parent_id를 주면 그 안의 세부 게시판
 *   PATCH  { "id": ..., "label": ... }                이름 변경. 이미 쓴 글에도 적용된다.
 *          { "id": ..., "move": "up" | "down" }       같은 단계 안에서 순서 변경
 *   DELETE { "id": ..., "move_to"?: ... }             삭제. 글이 있으면 move_to 게시판으로 옮긴다.
 */

function failed({ code, message }: { code?: string; message: string }) {
  if (code === "23505") return fail(409, "같은 이름의 게시판이 이미 있습니다.");
  console.error("[/api/admin/boards]", message);
  return isMissingTable(code)
    ? fail(503, "Supabase SQL Editor에서 supabase/stage8.sql을 먼저 실행해 주세요.")
    : fail(500, "처리하지 못했습니다. 잠시 후 다시 시도해 주세요.");
}

const badId = () => fail(400, "게시판 id가 올바르지 않습니다.");
const missing = () => fail(404, "게시판을 찾을 수 없습니다.");

export async function GET(request: Request) {
  if (!isAdmin(request)) return denied();
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();
  const { data, error } = await supabase
    .from("boards")
    .select("id, slug, label, parent_id, posts(count)")
    .order("position")
    .order("id");
  if (error) return failed(error);
  const rows = data as (Board & { posts: { count: number }[] })[];
  return Response.json({
    boards: inTreeOrder(
      rows.map(({ posts, ...board }) => ({ ...board, post_count: posts[0]?.count ?? 0 })),
    ),
  });
}

export async function POST(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  const label = validateBoardLabel(body?.label);
  if (!label.ok) return fail(400, label.error);
  const parentId = body?.parent_id ?? null;
  if (parentId !== null && !isUuid(parentId)) return badId();
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();

  if (parentId) {
    const parent = await supabase.from("boards").select("parent_id").eq("id", parentId).maybeSingle();
    if (parent.error) return failed(parent.error);
    if (!parent.data) return missing();
    if (parent.data.parent_id) return fail(400, "세부 게시판 안에는 게시판을 더 만들 수 없습니다.");
  }
  const last = await supabase
    .from("boards")
    .select("position")
    .order("position", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (last.error) return failed(last.error);

  const { data, error } = await supabase
    .from("boards")
    .insert({
      slug: `b-${randomUUID().slice(0, 8)}`,
      label: label.value,
      parent_id: parentId,
      position: (last.data?.position ?? 0) + 1,
    })
    .select("id")
    .single();
  return error ? failed(error) : Response.json(data, { status: 201 });
}

export async function PATCH(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  if (!isUuid(body?.id)) return badId();
  const { id, move } = body;
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();

  if (move === undefined) {
    const label = validateBoardLabel(body.label);
    if (!label.ok) return fail(400, label.error);
    // 글의 category는 외래 키(ON UPDATE CASCADE)가 함께 바꾼다.
    const { data, error } = await supabase
      .from("boards")
      .update({ label: label.value })
      .eq("id", id)
      .select("id");
    if (error) return failed(error);
    return data.length ? Response.json({ id }) : missing();
  }

  if (move !== "up" && move !== "down") return fail(400, "move 값이 올바르지 않습니다.");
  const { data, error } = await supabase
    .from("boards")
    .select("id, parent_id, position")
    .order("position")
    .order("id");
  if (error) return failed(error);
  const board = data.find((b) => b.id === id);
  if (!board) return missing();
  const siblings = data.filter((b) => b.parent_id === board.parent_id);
  const from = siblings.indexOf(board);
  const to = from + (move === "up" ? -1 : 1);
  if (to < 0 || to >= siblings.length) return Response.json({ id });
  [siblings[from], siblings[to]] = [siblings[to], siblings[from]];
  // 번호를 1부터 다시 매긴다. 도중에 실패해 번호가 겹쳐도 다음에 옮길 때 바로잡힌다.
  const results = await Promise.all(
    siblings.flatMap((b, i) =>
      b.position === i + 1
        ? []
        : [supabase.from("boards").update({ position: i + 1 }).eq("id", b.id)],
    ),
  );
  const broken = results.find((result) => result.error)?.error;
  return broken ? failed(broken) : Response.json({ id });
}

export async function DELETE(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  if (!isUuid(body?.id)) return badId();
  const moveTo = body.move_to ?? null;
  if (moveTo !== null && !isUuid(moveTo)) return badId();
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();

  const children = await supabase.from("boards").select("id").eq("parent_id", body.id).limit(1);
  if (children.error) return failed(children.error);
  if (children.data.length) return fail(409, "안에 있는 세부 게시판을 먼저 삭제해 주세요.");

  const { data, error } = await supabase.rpc("delete_board", {
    board_id: body.id,
    move_to: moveTo,
  });
  // 글이 남아 있다. PostgreSQL 버전에 따라 코드가 다르다.
  if (error?.code === "23503" || error?.code === "23001")
    return fail(409, "이 게시판에 글이 있습니다. 글을 옮길 게시판을 골라 주세요.");
  if (error) return failed(error);
  if (data === "missing") return missing();
  if (data === "bad_target") return fail(400, "글을 옮길 게시판을 다시 골라 주세요.");
  return Response.json({ id: body.id });
}
