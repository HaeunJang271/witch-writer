"use client";

import { adminFetch } from "@/lib/admin-client";
import { formatDate } from "@/lib/format";
import type { BlockedUser } from "@/lib/types";
import { ConfirmDelete } from "./DeleteDialog";

export type BlockTarget = { id: string; name: string; blocked: boolean };

/** 글이나 댓글 옆의 차단 버튼. 탈퇴한 회원이면 나오지 않는다. */
export function BlockButton({
  authorId,
  name,
  blockedIds,
  disabled,
  onBlock,
  className,
}: {
  authorId: string | null;
  name: string;
  blockedIds: Set<string>;
  disabled?: boolean;
  onBlock: (target: BlockTarget) => void;
  className: string;
}) {
  if (!authorId) return null;
  const blocked = blockedIds.has(authorId);
  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={`${name} 회원 ${blocked ? "차단 해제" : "차단"}`}
      onClick={() => onBlock({ id: authorId, name, blocked })}
      className={className}
    >
      {blocked ? "차단 해제" : "차단"}
    </button>
  );
}

/** 차단하거나 푸는 확인 모달. blocked는 지금 상태다. */
export function BlockDialog({
  secret,
  target,
  onClose,
  onDone,
}: {
  secret: string;
  target: BlockTarget;
  onClose: () => void;
  onDone: () => void;
}) {
  return (
    <ConfirmDelete
      title={target.blocked ? "차단을 해제할까요?" : "이 회원을 차단할까요?"}
      action={target.blocked ? "해제" : "차단"}
      onClose={onClose}
      remove={async () => {
        await adminFetch(secret, {
          path: "/users",
          method: "PATCH",
          body: { id: target.id, blocked: !target.blocked },
        });
        onDone();
      }}
    >
      {target.blocked
        ? `‘${target.name}’ 회원이 다시 글과 댓글을 쓸 수 있습니다.`
        : `‘${target.name}’ 회원이 글과 댓글을 쓰거나 고칠 수 없게 됩니다. 이미 올린 글과 댓글은 그대로 남습니다.`}
    </ConfirmDelete>
  );
}

/** 관리 화면의 차단 탭 */
export function AdminBlocks({
  users,
  message,
  onSelect,
}: {
  users: BlockedUser[] | null;
  message: string;
  onSelect: (target: BlockTarget) => void;
}) {
  return (
    <>
      <p role="status" className="min-h-14 py-3.5 text-[0.9375rem] text-ash">
        {message || (users ? "" : "차단한 회원을 불러오는 중입니다.")}
      </p>
      {users?.length === 0 && (
        <p className="border-y border-silver-soft py-16 text-center font-title text-xl">
          차단한 회원이 없습니다.
        </p>
      )}
      {users && users.length > 0 && (
        <ul className="border-t border-silver-soft">
          {users.map((user) => (
            <li
              key={user.id}
              className="flex items-center justify-between gap-4 border-b border-silver-soft py-4"
            >
              <div className="min-w-0">
                <p className="wrap-anywhere">{user.nickname}</p>
                <p className="mt-1 text-sm text-ash">
                  <time dateTime={user.blocked_at}>{formatDate(user.blocked_at)}</time> 차단
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelect({ id: user.id, name: user.nickname, blocked: true })}
                className="btn btn-line shrink-0 px-4 text-sm"
              >
                차단 해제
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
