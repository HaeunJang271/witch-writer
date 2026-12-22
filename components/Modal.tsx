"use client";

import { type ReactNode, useEffect, useId, useRef } from "react";
import { CardArch } from "./NouveauOrnaments";

type Labelled = { "aria-label": string } | { "aria-labelledby": string };

/** 네이티브 dialog 기반 모달. Esc와 바깥 클릭으로 닫힌다. */
export function Modal({
  onClose,
  className,
  children,
  ...label
}: { onClose: () => void; className: string; children: ReactNode } & Labelled) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      {...label}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className={className}
    >
      {children}
    </dialog>
  );
}

/** 아치 장식이 있는 확인용 모달 */
export function ModalCard({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const id = useId();
  return (
    <Modal
      onClose={onClose}
      aria-labelledby={id}
      className="m-auto max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto overscroll-contain rounded-[2px] border border-brass bg-paper text-ink backdrop:bg-ink/40"
    >
      <div className="relative px-5 pt-12 pb-6 sm:px-7 sm:pb-7 text-center">
        <CardArch className="absolute top-2 left-1/2 -translate-x-1/2" />
        <h2 id={id} className="font-title text-2xl">
          {title}
        </h2>
        {children}
      </div>
    </Modal>
  );
}
