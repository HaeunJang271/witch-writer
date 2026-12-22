import "server-only";

export const fail = (status: number, error: string, extra?: object) =>
  Response.json({ error, ...extra }, { status });

export const notConfigured = () =>
  fail(503, "아직 데이터베이스가 연결되지 않았습니다. .env.local을 확인해 주세요.");

/** JSON 객체 본문을 읽는다. 형식이 다르면 null. */
export async function readJson(
  request: Request,
): Promise<Record<string, unknown> | null> {
  try {
    const body: unknown = await request.json();
    return body && typeof body === "object" && !Array.isArray(body)
      ? (body as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}
