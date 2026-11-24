import type { UploadSignature } from "./shared";

export const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];

/** Upload one file straight from the browser to Cloudinary using a server-issued signature. */
export async function uploadToCloudinary(signature: UploadSignature, file: File): Promise<{ publicId: string }> {
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", signature.apiKey);
  form.append("timestamp", String(signature.timestamp));
  form.append("signature", signature.signature);
  form.append("folder", signature.folder);
  form.append("allowed_formats", signature.allowedFormats);

  const res = await fetch(signature.uploadUrl, { method: "POST", body: form });
  const json = (await res.json().catch(() => null)) as { public_id?: string; error?: { message?: string } } | null;
  if (!res.ok || !json?.public_id) {
    throw new Error(json?.error?.message || `Upload failed (${res.status}).`);
  }
  return { publicId: json.public_id };
}
