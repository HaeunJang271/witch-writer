import type { ReactNode } from "react";
import { VineLine } from "./NouveauOrnaments";

/** 빈 상태·오류 안내 */
export function Notice({
  title,
  children,
  as: Heading = "h2",
}: {
  title: string;
  children: ReactNode;
  as?: "h1" | "h2";
}) {
  return (
    <div className="flex flex-col items-center border-y border-silver-soft px-4 py-16 text-center">
      <VineLine />
      <Heading className="mt-6 font-title text-2xl">{title}</Heading>
      <div className="mt-3 flex max-w-md flex-col items-center gap-7 text-ash">{children}</div>
    </div>
  );
}
