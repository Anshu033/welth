import { scanReceipt } from "@/actions/transaction";

const LIMIT = 4 * 1024 * 1024;

// Phone photos are large and slow to upload, so shrink them first.
async function shrink(file) {
  if (!file.type.startsWith("image/") || file.size <= 400 * 1024) return file;
  let bitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }
  const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.85));
  // Keep the original if re-encoding did not make it smaller.
  if (!blob || blob.size >= file.size) return file;
  return new File([blob], "receipt.jpg", { type: "image/jpeg" });
}

export async function readReceipt(file) {
  if (file.size > 10 * 1024 * 1024) return { error: "The file must be smaller than 10 MB." };
  const upload = await shrink(file);
  if (upload.size > LIMIT) return { error: "PDF files must be smaller than 4 MB." };
  const form = new FormData();
  form.append("file", upload);
  try {
    return await scanReceipt(form);
  } catch {
    return { error: "Couldn't reach the scanner. Please try again." };
  }
}

export const RECEIPT_ACCEPT = "image/jpeg,image/png,image/webp,image/heic,image/heif,application/pdf";
