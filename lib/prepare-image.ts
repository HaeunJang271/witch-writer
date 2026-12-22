import { IMAGE_TYPES, MAX_IMAGE_BYTES } from "./images";

const MAX_EDGE = 2000;

/**
 * 브라우저에서 이미지를 다시 그려 JPEG로 만든다.
 * 사진에 숨은 촬영 위치(EXIF GPS)가 익명 글에 딸려 나가지 않게 하고, 용량도 줄인다.
 */
export async function prepareImage(file: File): Promise<Blob> {
  if (!IMAGE_TYPES.includes(file.type))
    throw new Error("JPG, PNG, WebP 이미지만 올릴 수 있습니다.");
  if (file.size > MAX_IMAGE_BYTES)
    throw new Error("이미지는 한 장에 5MB까지 올릴 수 있습니다.");

  const unreadable = new Error("읽을 수 없는 이미지입니다. 다른 파일을 골라 주세요.");
  const bitmap = await createImageBitmap(file).catch(() => {
    throw unreadable;
  });
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw unreadable;
  context.fillStyle = "#fff"; // JPEG에는 투명도가 없다.
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(unreadable)), "image/jpeg", 0.88),
  );
}
