import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";

const sha256 = (value: string) => createHash("sha256").update(value).digest();

/** 글 id를 솔트로 섞어, 같은 PIN이라도 글마다 해시가 달라지게 한다. */
export const hashPin = (postId: string, pin: string) =>
  sha256(`${postId}:${pin}`).toString("hex");

/** 길이 차이와 비교 시간이 드러나지 않는 문자열 비교. */
export const safeEqual = (a: string, b: string) =>
  timingSafeEqual(sha256(a), sha256(b));
