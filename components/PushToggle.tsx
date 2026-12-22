"use client";

import { Bell, BellOff } from "lucide-react";
import { useEffect, useState } from "react";
import { AdminError, adminFetch, saveSecret } from "@/lib/admin-client";

const PUBLIC_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

type Status = "checking" | "on" | "off" | "denied" | "unsupported" | "ios" | "unconfigured";

const LABELS: Record<Status, string> = {
  checking: "확인하는 중",
  on: "켜짐",
  off: "꺼짐",
  denied: "차단됨",
  unsupported: "미지원",
  ios: "미지원",
  unconfigured: "설정 필요",
};

const HINTS: Partial<Record<Status, string>> = {
  denied: "브라우저 설정에서 이 사이트의 알림을 허용한 뒤 새로고침해 주세요.",
  unsupported: "이 브라우저는 알림을 지원하지 않습니다. https 주소로 열었는지도 확인해 주세요.",
  ios: "iPhone과 iPad에서는 공유 메뉴에서 이 화면을 홈 화면에 추가한 뒤, 그 앱에서 켤 수 있습니다.",
  unconfigured: "서버에 알림 키(VAPID)를 넣고 다시 빌드해 주세요.",
};

function keyBytes(base64url: string) {
  const text = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(text, (char) => char.charCodeAt(0));
}

/** 지금 서버 키로 만든 구독인지 확인한다. 키를 바꾸면 예전 구독으로는 알림이 오지 않는다. */
function usesCurrentKey(subscription: PushSubscription, key: string) {
  const used = subscription.options.applicationServerKey;
  if (!used) return true;
  const a = new Uint8Array(used);
  const b = keyBytes(key);
  return a.length === b.length && a.every((byte, i) => byte === b[i]);
}

async function currentSubscription() {
  const registration = await navigator.serviceWorker.getRegistration("/");
  return (await registration?.pushManager.getSubscription()) ?? null;
}

const save = (secret: string, subscription: PushSubscription) =>
  adminFetch(secret, {
    path: "/push/subscribe",
    method: "POST",
    body: subscription.toJSON(),
  });

async function detect(secret: string): Promise<Status> {
  if (!("serviceWorker" in navigator && "PushManager" in window && "Notification" in window)) {
    // iPadOS는 자신을 Mac이라고 알린다.
    const ios =
      /iPad|iPhone|iPod/.test(navigator.userAgent) ||
      (navigator.userAgent.includes("Mac") && navigator.maxTouchPoints > 1);
    return ios ? "ios" : "unsupported";
  }
  if (!PUBLIC_KEY) return "unconfigured";
  if (Notification.permission === "denied") return "denied";
  const subscription = await currentSubscription();
  if (!subscription || !usesCurrentKey(subscription, PUBLIC_KEY)) return "off";
  // 서버에서 지워졌을 수 있으니 다시 맞춘다.
  await save(secret, subscription);
  return "on";
}

async function turnOn(secret: string, key: string): Promise<Status> {
  // 권한 창은 누른 직후에 띄워야 하므로 등록이 끝나기를 기다리지 않는다.
  const [, permission] = await Promise.all([
    navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }),
    Notification.requestPermission(),
  ]);
  if (permission !== "granted") return permission === "denied" ? "denied" : "off";

  const { pushManager } = await navigator.serviceWorker.ready;
  let subscription = await pushManager.getSubscription();
  if (subscription && !usesCurrentKey(subscription, key)) {
    await subscription.unsubscribe();
    subscription = null;
  }
  subscription ??= await pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: keyBytes(key),
  });
  try {
    await save(secret, subscription);
  } catch (error) {
    await subscription.unsubscribe();
    throw error;
  }
  return "on";
}

async function turnOff(secret: string): Promise<Status> {
  const subscription = await currentSubscription();
  if (subscription) {
    await adminFetch(secret, {
      path: "/push/subscribe",
      method: "DELETE",
      body: { endpoint: subscription.endpoint },
    });
    await subscription.unsubscribe();
  }
  return "off";
}

/** 이 기기의 새 글 알림. 로그인한 관리자 화면에서만 쓴다. */
export function PushToggle({ secret }: { secret: string }) {
  const [status, setStatus] = useState<Status>("checking");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const report = (cause: unknown) => {
    if (cause instanceof AdminError) {
      if (cause.status === 401) saveSecret(null);
      return setMessage(cause.message);
    }
    console.error(cause);
    setMessage("이 브라우저에서 알림을 설정하지 못했습니다. 다시 시도해 주세요.");
  };

  useEffect(() => {
    let current = true;
    detect(secret)
      .then((next) => current && setStatus(next))
      .catch((cause) => {
        if (!current) return;
        setStatus("off");
        report(cause);
      });
    return () => {
      current = false;
    };
  }, [secret]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (cause) {
      report(cause);
    } finally {
      setBusy(false);
    }
  }

  const toggle = () =>
    run(async () => {
      const next =
        status === "on" ? await turnOff(secret) : await turnOn(secret, PUBLIC_KEY as string);
      setStatus(next);
      if (next === "on") setMessage("새 글이 올라오면 이 기기로 알립니다.");
    });

  const test = () =>
    run(async () => {
      const subscription = await currentSubscription();
      if (!subscription) return setStatus("off");
      await adminFetch(secret, {
        path: "/push/test",
        method: "POST",
        body: { endpoint: subscription.endpoint },
      });
      setMessage("테스트 알림을 보냈습니다. 보이지 않으면 기기의 알림 설정을 확인해 주세요.");
    });

  const Icon = status === "on" ? Bell : BellOff;
  const button = "btn btn-line min-h-11 px-4 text-sm max-sm:px-2";
  const note = message || HINTS[status];

  return (
    <section aria-label="새 글 알림" className="mb-6 border border-silver bg-paper px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <p className="flex min-h-11 items-center gap-2.5 text-[0.9375rem]">
          <Icon size={18} strokeWidth={1.25} aria-hidden="true" className="text-ash" />
          이 기기의 새 글 알림
          <span className={status === "on" ? "font-medium text-oxblood" : "text-ash"}>
            {LABELS[status]}
          </span>
        </p>
        {(status === "on" || status === "off") && (
          <div className="flex gap-2 max-sm:w-full max-sm:*:flex-1">
            {status === "on" && (
              <button type="button" onClick={test} disabled={busy} className={button}>
                테스트 알림 보내기
              </button>
            )}
            <button type="button" onClick={toggle} disabled={busy} className={button}>
              {status === "on" ? "알림 끄기" : "알림 켜기"}
            </button>
          </div>
        )}
      </div>
      <p role="status" className="text-sm text-ash not-empty:mt-1.5 not-empty:pb-1">
        {note}
      </p>
    </section>
  );
}
