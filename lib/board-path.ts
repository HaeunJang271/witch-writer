import type { Board } from "./types";

/** 고르는 목록에 쓰는 이름. 세부 게시판은 "자유 › 질문"처럼 쓴다. */
export function boardPath(board: Board, boards: Board[]): string {
  const parent = boards.find((b) => b.id === board.parent_id);
  return parent ? `${parent.label} › ${board.label}` : board.label;
}
