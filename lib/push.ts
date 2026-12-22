import "server-only";
import { after } from "next/server";
import { sendNotification } from "web-push";
import { getSupabaseAdmin } from "./supabase-admin";

type Payload = { title: string; body: string; url: string };

type PendingPost = {
  id: string;
  title: string;
  authorName: string;
  category: string;
  /** 공개된 글을 작성자가 고쳐서 다시 대기로 돌아온 경우 */
  edited?: boolean;
};

function vapidDetails() {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  return publicKey && privateKey && subject ? { publicKey, privateKey, subject } : null;
}

/** endpoint를 주면 그 기기에만 보낸다. 키나 DB가 설정되지 않았으면 null. */
async function send(
  payload: Payload,
  endpoint?: string,
): Promise<{ sent: number; failed: number } | null> {
  const vapid = vapidDetails();
  const supabase = getSupabaseAdmin();
  if (!vapid || !supabase) return null;

  let query = supabase.from("push_subscriptions").select("endpoint, p256dh, auth");
  if (endpoint) query = query.eq("endpoint", endpoint);
  const { data, error } = await query;
  if (error) throw new Error(error.message);

  const results = await Promise.allSettled(
    // async로 감싸 잘못된 키 때문에 바로 던지는 오류도 기기별 실패로 센다.
    data.map(async ({ endpoint, p256dh, auth }) =>
      sendNotification({ endpoint, keys: { p256dh, auth } }, JSON.stringify(payload), {
        vapidDetails: vapid,
        TTL: 24 * 60 * 60,
        urgency: "high",
        timeout: 8000,
      }),
    ),
  );

  const expired: string[] = [];
  results.forEach((result, i) => {
    if (result.status === "fulfilled") return;
    const status: unknown = result.reason?.statusCode;
    if (status === 404 || status === 410) expired.push(data[i].endpoint);
    else console.error("[push]", status ?? "", result.reason?.message || result.reason?.code);
  });
  // endpoint가 길어 한 요청에 모으면 주소 길이 제한에 걸릴 수 있다.
  await Promise.all(
    expired.map((gone) => supabase.from("push_subscriptions").delete().eq("endpoint", gone)),
  );

  const sent = results.filter((result) => result.status === "fulfilled").length;
  return { sent, failed: results.length - sent };
}

/** 승인을 기다리는 글이 생겼다고 관리자 기기에 알린다. */
export const sendAdminPendingNotification = (post: PendingPost) =>
  send({
    title: post.edited ? "고친 글이 승인을 기다립니다" : "새 글이 승인을 기다립니다",
    body: `${post.title}\n${post.authorName} · ${post.category}`,
    url: "/admin",
  });

export const sendTestNotification = (endpoint: string) =>
  send(
    { title: "테스트 알림", body: "이 기기에서 새 글 알림을 받습니다.", url: "/admin" },
    endpoint,
  );

/** 응답을 보낸 뒤에 알린다. 알림이 늦거나 실패해도 글 접수에는 영향이 없다. */
export function notifyPending(post: PendingPost) {
  after(async () => {
    try {
      await sendAdminPendingNotification(post);
    } catch (error) {
      console.error("[push]", error instanceof Error ? error.message : error);
    }
  });
}
