// 관리자 푸시 알림 전용 서비스 워커. 페이지를 캐시하거나 요청을 가로채지 않는다.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data?.json() ?? {};
  } catch {
    // 형식이 달라도 알림은 띄운다. 띄우지 않으면 브라우저가 구독을 끊을 수 있다.
  }
  event.waitUntil(
    self.registration.showNotification(data.title || "마법학교의 그리모어", {
      body: data.body || "",
      icon: "/icon-192.png",
      lang: "ko",
      data: { url: data.url || "/admin" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  event.waitUntil(open(event.notification.data?.url || "/admin"));
});

async function open(url) {
  const target = new URL(url, self.location.origin);
  const tabs = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  const path = (tab) => new URL(tab.url).pathname;
  // 관리 화면이 열려 있으면 그 탭을 쓴다. 글을 쓰거나 고치던 탭은 내용이 사라지므로 건드리지 않는다.
  const tab =
    tabs.find((t) => path(t) === target.pathname) ??
    tabs.find((t) => !/^\/(write|mypage)(\/|$)|\/edit\/?$/.test(path(t)));
  if (tab) {
    try {
      const moved = await tab.navigate(target.href);
      await (moved ?? tab).focus();
      return;
    } catch {
      // 옮길 수 없는 탭이면 새 창을 연다.
    }
  }
  await self.clients.openWindow(target.href);
}
