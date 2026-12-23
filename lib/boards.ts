import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { fail } from "./api";
import { DEFAULT_BOARDS } from "./constants";
import { getSupabase } from "./supabase";
import type { Board } from "./types";

/** 없는 테이블이라는 오류인지. stage8.sql을 실행하기 전이다. */
export const isMissingTable = (code?: string) => code === "42P01" || code === "PGRST205";

/** 글을 저장하는 사이 운영자가 게시판을 지우거나 이름을 바꿨을 때의 외래 키 오류 */
export const BOARD_GONE = "23503";
export const boardGone = () =>
  fail(400, "고른 게시판이 방금 바뀌거나 없어졌습니다. 새 탭에서 게시판을 확인해 주세요.", {
    errors: { category: "이 게시판은 지금 쓸 수 없습니다. 다른 게시판을 골라 주세요." },
  });

/** 게시판 바로 뒤에 그 세부 게시판이 오게 늘어놓는다. */
export const inTreeOrder = <T extends Board>(boards: T[]): T[] =>
  boards
    .filter((board) => !board.parent_id)
    .flatMap((board) => [board, ...boards.filter((child) => child.parent_id === board.id)]);

/** ready가 false면 아직 stage8.sql을 실행하지 않은 DB다. 기본 게시판만 있고 글 고정은 없다. */
export type BoardList = { boards: Board[]; ready: boolean };

const DEFAULTS: BoardList = {
  boards: DEFAULT_BOARDS.map((board) => ({ ...board, id: board.slug, parent_id: null })),
  ready: false,
};

/** 게시판 목록. 불러오지 못하면 throw. */
export const getBoards = cache(async (): Promise<BoardList> => {
  const supabase = getSupabase();
  if (!supabase) return DEFAULTS;
  await connection();
  const { data, error } = await supabase
    .from("boards")
    .select("id, slug, label, parent_id")
    .order("position")
    .order("id");
  if (isMissingTable(error?.code)) return DEFAULTS;
  if (error) throw new Error(`게시판을 불러오지 못했습니다: ${error.message}`);
  return { boards: inTreeOrder(data as Board[]), ready: true };
});
