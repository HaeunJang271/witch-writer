import { denied, isAdmin } from "@/lib/admin-auth";
import { fail, readJson } from "@/lib/api";
import { sendTestNotification } from "@/lib/push";

/** { "endpoint": ... } 기기 한 대에만 시험 알림을 보낸다. */
export async function POST(request: Request) {
  if (!isAdmin(request)) return denied();
  const body = await readJson(request);
  if (typeof body?.endpoint !== "string" || !body.endpoint)
    return fail(400, "구독 정보가 올바르지 않습니다.");

  try {
    const result = await sendTestNotification(body.endpoint);
    if (!result) return fail(503, "서버에 알림 키가 설정되지 않았습니다. .env.local을 확인해 주세요.");
    if (result.sent === 0)
      return fail(502, "알림을 보내지 못했습니다. 알림을 껐다가 다시 켜 주세요.");
    return Response.json({ sent: result.sent });
  } catch (error) {
    console.error("[/api/admin/push/test]", error instanceof Error ? error.message : error);
    return fail(500, "알림을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
}
