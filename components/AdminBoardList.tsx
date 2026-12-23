"use client";

import { ArrowDown, ArrowUp } from "lucide-react";
import { type FormEvent, useEffect, useId, useState } from "react";
import { AdminError, adminFetch, saveSecret } from "@/lib/admin-client";
import { boardPath } from "@/lib/board-path";
import { LIMITS } from "@/lib/constants";
import type { AdminBoardRow } from "@/lib/types";
import { validateBoardLabel } from "@/lib/validation";
import { ConfirmDelete } from "./DeleteDialog";
import { fieldProps, FormField } from "./FormField";
import { ModalCard } from "./Modal";

/** 이름을 적는 창. board가 있으면 이름 변경, 없으면 추가(parent가 있으면 그 안에). */
type Naming = { board?: AdminBoardRow; parent?: AdminBoardRow };

const path = "/boards";

/** 관리 화면의 게시판 탭: 추가, 이름 변경, 순서 변경, 삭제 */
export function AdminBoardList({ secret }: { secret: string }) {
  const [boards, setBoards] = useState<AdminBoardRow[] | null>(null);
  const [reload, setReload] = useState(0);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [naming, setNaming] = useState<Naming | null>(null);
  const [deleting, setDeleting] = useState<AdminBoardRow | null>(null);

  const report = (cause: unknown) => {
    if (cause instanceof AdminError && cause.status === 401) saveSecret(null);
    setMessage(cause instanceof AdminError ? cause.message : "처리하지 못했습니다.");
  };

  useEffect(() => {
    let current = true;
    adminFetch<{ boards: AdminBoardRow[] }>(secret, { path })
      .then((result) => current && setBoards(result.boards))
      .catch((cause) => current && report(cause))
      .finally(() => current && setBusy(false));
    return () => {
      current = false;
    };
  }, [secret, reload]);

  const done = (text: string) => {
    setMessage(text);
    setReload((n) => n + 1);
  };

  async function move(board: AdminBoardRow, direction: "up" | "down") {
    setBusy(true); // 새 순서를 받을 때까지 막는다.
    try {
      await adminFetch(secret, { path, method: "PATCH", body: { id: board.id, move: direction } });
      done(`‘${board.label}’ 게시판의 순서를 바꿨습니다.`);
    } catch (cause) {
      report(cause);
      setBusy(false);
    }
  }

  const button = "btn btn-line px-4 text-sm max-md:px-2";

  return (
    <>
      <p role="status" className="min-h-14 py-3.5 text-[0.9375rem] text-ash">
        {message || (boards ? "" : "게시판을 불러오는 중입니다.")}
      </p>
      {boards && (
        <>
          <ul className="border-t border-silver-soft">
            {boards.map((board) => {
              const siblings = boards.filter((b) => b.parent_id === board.parent_id);
              return (
                <li
                  key={board.id}
                  className={`flex flex-col gap-3 border-b border-silver-soft py-4 md:flex-row md:items-center md:justify-between ${
                    board.parent_id ? "pl-5 sm:pl-8" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <p className={board.parent_id ? "" : "font-title text-xl"}>{board.label}</p>
                    <p className="text-sm text-ash">
                      {board.parent_id && "세부 게시판 · "}글 {board.post_count}개
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2 max-md:*:flex-auto">
                    <button
                      type="button"
                      disabled={busy || siblings[0] === board}
                      aria-label={`${board.label} 위로`}
                      onClick={() => move(board, "up")}
                      className={button}
                    >
                      <ArrowUp size={16} strokeWidth={1.25} />
                    </button>
                    <button
                      type="button"
                      disabled={busy || siblings.at(-1) === board}
                      aria-label={`${board.label} 아래로`}
                      onClick={() => move(board, "down")}
                      className={button}
                    >
                      <ArrowDown size={16} strokeWidth={1.25} />
                    </button>
                    {!board.parent_id && (
                      <button
                        type="button"
                        aria-label={`${board.label} 안에 세부 게시판 추가`}
                        onClick={() => setNaming({ parent: board })}
                        className={button}
                      >
                        세부 추가
                      </button>
                    )}
                    <button
                      type="button"
                      aria-label={`${board.label} 이름 변경`}
                      onClick={() => setNaming({ board })}
                      className={button}
                    >
                      이름 변경
                    </button>
                    <button
                      type="button"
                      aria-label={`${board.label} 삭제`}
                      onClick={() => setDeleting(board)}
                      className={`${button} text-oxblood`}
                    >
                      삭제
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="mt-8 text-center">
            <button
              type="button"
              onClick={() => setNaming({})}
              className="btn btn-solid w-full sm:w-auto"
            >
              게시판 추가
            </button>
          </div>
        </>
      )}

      {naming && (
        <NameDialog
          secret={secret}
          naming={naming}
          onClose={() => setNaming(null)}
          onDone={(label) =>
            done(
              naming.board
                ? `‘${naming.board.label}’ 게시판의 이름을 ‘${label}’(으)로 바꿨습니다.`
                : `‘${label}’ 게시판을 추가했습니다.`,
            )
          }
        />
      )}
      {deleting && boards && (
        <DeleteBoardDialog
          secret={secret}
          board={boards.find((b) => b.id === deleting.id) ?? deleting}
          boards={boards}
          onClose={() => setDeleting(null)}
          onChanged={() => setReload((n) => n + 1)}
          onDone={() => done(`‘${deleting.label}’ 게시판을 삭제했습니다.`)}
        />
      )}
    </>
  );
}

function NameDialog({
  secret,
  naming: { board, parent },
  onClose,
  onDone,
}: {
  secret: string;
  naming: Naming;
  onClose: () => void;
  onDone: (label: string) => void;
}) {
  const formId = useId();
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const checked = validateBoardLabel(new FormData(event.currentTarget).get("label"));
    if (!checked.ok) return setError(checked.error);
    setError("");
    setSending(true);
    try {
      await adminFetch(secret, {
        path,
        method: board ? "PATCH" : "POST",
        body: { label: checked.value, ...(board ? { id: board.id } : { parent_id: parent?.id }) },
      });
      onDone(checked.value);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "저장하지 못했습니다.");
      setSending(false);
    }
  }

  return (
    <ModalCard
      title={board ? "게시판 이름 변경" : parent ? `‘${parent.label}’ 안에 추가` : "게시판 추가"}
      onClose={onClose}
    >
      <form onSubmit={submit} noValidate className="mt-6">
        <div className="text-left">
          <FormField
            form={formId}
            name="label"
            label="게시판 이름"
            hint={board && "이미 쓴 글에도 새 이름이 나옵니다."}
            error={error}
          >
            <input
              {...fieldProps(formId, "label", error, Boolean(board))}
              defaultValue={board?.label}
              maxLength={LIMITS.board}
              autoComplete="off"
              autoFocus
            />
          </FormField>
        </div>
        <div className="mt-7 grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="btn btn-line px-3">
            취소
          </button>
          <button type="submit" disabled={sending} className="btn btn-solid px-3">
            {sending ? "저장하는 중" : "저장"}
          </button>
        </div>
      </form>
    </ModalCard>
  );
}

function DeleteBoardDialog({
  secret,
  board,
  boards,
  onClose,
  onChanged,
  onDone,
}: {
  secret: string;
  board: AdminBoardRow;
  boards: AdminBoardRow[];
  onClose: () => void;
  onChanged: () => void;
  onDone: () => void;
}) {
  const selectId = useId();
  const [target, setTarget] = useState("");
  const hasPosts = board.post_count > 0;

  return (
    <ConfirmDelete
      title="게시판을 삭제할까요?"
      onClose={onClose}
      remove={async () => {
        if (hasPosts && !target) throw new Error("글을 옮길 게시판을 골라 주세요.");
        try {
          await adminFetch(secret, {
            path,
            method: "DELETE",
            body: { id: board.id, move_to: hasPosts ? target : null },
          });
        } catch (cause) {
          // 그사이 글이 올라왔으면 글 수를 다시 받아 옮길 곳을 고르게 한다.
          if (cause instanceof AdminError && cause.status === 409) onChanged();
          throw cause;
        }
        onDone();
      }}
    >
      {hasPosts
        ? `‘${board.label}’ 게시판의 글 ${board.post_count}개(숨긴 글 포함)를 다른 게시판으로 옮기고 지웁니다. 옮긴 글의 고정은 풀립니다.`
        : `‘${board.label}’ 게시판을 지웁니다.`}
      {hasPosts && (
        <>
          <label htmlFor={selectId} className="mt-5 mb-2 block text-left font-medium text-ink">
            글을 옮길 게시판
          </label>
          <select
            id={selectId}
            value={target}
            onChange={(event) => setTarget(event.target.value)}
            className="field text-ink"
          >
            <option value="" disabled>
              골라 주세요
            </option>
            {boards
              .filter((b) => b.id !== board.id)
              .map((b) => (
                <option key={b.id} value={b.id}>
                  {boardPath(b, boards)}
                </option>
              ))}
          </select>
        </>
      )}
    </ConfirmDelete>
  );
}
