"use client";

import { useState } from "react";

export function LogoutButton({ className }: { className: string }) {
  const [label, setLabel] = useState("로그아웃");
  const [busy, setBusy] = useState(false);

  async function logout() {
    setBusy(true);
    try {
      // 모든 화면에 들어가는 버튼이라, 인증 코드는 누를 때 불러온다.
      const { getBrowserSupabase } = await import("@/lib/supabase-browser");
      const result = await getBrowserSupabase()?.auth.signOut({ scope: "local" });
      if (result?.error) throw result.error;
      // 새로 불러와서, 보존된 화면에 남은 내 글과 프로필까지 비운다.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.assign("/");
    } catch {
      setLabel("다시 시도");
      setBusy(false);
    }
  }

  return (
    <button type="button" onClick={logout} disabled={busy} className={className}>
      {label}
    </button>
  );
}
