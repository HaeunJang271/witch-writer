import { randomUUID } from "node:crypto";
import { fail, notConfigured } from "@/lib/api";
import { refuseBlocked } from "@/lib/blocks";
import { IMAGE_BUCKET, IMAGE_TYPES, MAX_IMAGE_BYTES } from "@/lib/images";
import { needLogin } from "@/lib/own-posts";
import { isLimited } from "@/lib/rate-limit";
import { getSupabaseAdmin } from "@/lib/supabase-admin";
import { getUser } from "@/lib/supabase-server";

/** 브라우저가 알려 준 형식은 믿을 수 없으므로 파일 앞부분으로 판별한다. */
function detectType(bytes: Buffer): { ext: string; type: string } | null {
  if (bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff])))
    return { ext: "jpg", type: "image/jpeg" };
  if (bytes.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))
    return { ext: "png", type: "image/png" };
  if (
    bytes.toString("latin1", 0, 4) === "RIFF" &&
    bytes.toString("latin1", 8, 12) === "WEBP"
  )
    return { ext: "webp", type: "image/webp" };
  return null;
}

/** multipart/form-data의 file 필드로 이미지 한 장을 받는다. */
export async function POST(request: Request) {
  const supabase = getSupabaseAdmin();
  if (!supabase) return notConfigured();

  const user = await getUser();
  if (!user) return needLogin();
  const refused = await refuseBlocked(user.id);
  if (refused) return refused;

  if (isLimited(`upload:${user.id}`, 20, 60_000))
    return fail(429, "이미지를 너무 자주 올리고 있습니다. 잠시 후 다시 시도해 주세요.");

  const tooLarge = "이미지는 한 장에 5MB까지 올릴 수 있습니다.";
  // 본문을 읽기 전에 거른다. 여유분은 multipart 구분자 몫이다.
  if (Number(request.headers.get("content-length")) > MAX_IMAGE_BYTES + 10_000)
    return fail(413, tooLarge);

  const file = await request
    .formData()
    .then((form) => form.get("file"))
    .catch(() => null);
  if (!(file instanceof File)) return fail(400, "이미지 파일이 없습니다.");
  if (file.size > MAX_IMAGE_BYTES) return fail(413, tooLarge);

  const bytes = Buffer.from(await file.arrayBuffer());
  const detected = detectType(bytes);
  if (!detected || !IMAGE_TYPES.includes(file.type))
    return fail(415, "JPG, PNG, WebP 이미지만 올릴 수 있습니다.");

  const name = `${randomUUID()}.${detected.ext}`;
  const bucket = supabase.storage.from(IMAGE_BUCKET);
  const { error } = await bucket.upload(name, bytes, { contentType: detected.type });
  if (error) {
    console.error("[POST /api/upload]", error.message);
    return fail(500, "이미지를 올리지 못했습니다. 잠시 후 다시 시도해 주세요.");
  }
  return Response.json({ url: bucket.getPublicUrl(name).data.publicUrl }, { status: 201 });
}
