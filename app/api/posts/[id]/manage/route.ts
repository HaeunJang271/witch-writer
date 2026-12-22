import { readJson } from "@/lib/api";
import { openWithPin } from "@/lib/pin-auth";

/** { "pin": "0000" } 작성자가 자기 글을 연다. PIN을 주소에 남기지 않으려고 POST로 받는다. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const body = await readJson(request);
  const opened = await openWithPin(request, (await params).id, body?.pin);
  return opened.ok ? Response.json({ post: opened.post }) : opened.response;
}
