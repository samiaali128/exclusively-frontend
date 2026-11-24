import "server-only";
import {
  ALLOWED_FORMATS,
  cloudName,
  type UploadSignature,
} from "./shared";

/**
 * Server-side Cloudinary access. The API secret never leaves the server:
 *  - browsers upload directly to Cloudinary using a short-lived, folder-scoped signature
 *  - the server verifies uploads and deletes assets with the Admin/Upload APIs
 */

const apiUrl = (process.env.CLOUDINARY_API_URL || "https://api.cloudinary.com").replace(/\/+$/, "");

export class CloudinaryConfigError extends Error {
  constructor() {
    super(
      "Cloudinary is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.",
    );
    this.name = "CloudinaryConfigError";
  }
}

function credentials() {
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw new CloudinaryConfigError();
  return { apiKey, apiSecret };
}

async function sha1Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-1", new TextEncoder().encode(input));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Cloudinary signature: SHA-1 of the alphabetically sorted "k=v&k=v" string followed by the secret. */
export async function signParams(params: Record<string, string | number | boolean>, apiSecret: string) {
  const toSign = Object.keys(params)
    .filter((key) => params[key] !== "" && params[key] !== undefined)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return sha1Hex(toSign + apiSecret);
}

/** Signature that lets a manager's browser upload one batch of images into `folder`. */
export async function createUploadSignature(folder: string): Promise<UploadSignature> {
  const { apiKey, apiSecret } = credentials();
  const timestamp = Math.floor(Date.now() / 1000);
  const allowedFormats = ALLOWED_FORMATS.join(",");
  const signature = await signParams({ allowed_formats: allowedFormats, folder, timestamp }, apiSecret);
  return {
    uploadUrl: `${apiUrl}/v1_1/${cloudName}/image/upload`,
    apiKey,
    timestamp,
    folder,
    allowedFormats,
    signature,
  };
}

export type CloudinaryAsset = {
  publicId: string;
  width: number;
  height: number;
  format: string;
  bytes: number;
};

/** Look an asset up with the Admin API. Returns null if it does not exist. */
export async function getAsset(publicId: string): Promise<CloudinaryAsset | null> {
  const { apiKey, apiSecret } = credentials();
  const path = publicId.split("/").map(encodeURIComponent).join("/");
  const res = await fetch(`${apiUrl}/v1_1/${cloudName}/resources/image/upload/${path}`, {
    headers: { Authorization: `Basic ${btoa(`${apiKey}:${apiSecret}`)}` },
    cache: "no-store",
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`Cloudinary lookup failed (${res.status})`);
  const data = (await res.json()) as Partial<{ public_id: string; width: number; height: number; format: string; bytes: number }>;
  if (!data.public_id) return null;
  return {
    publicId: data.public_id,
    width: Number(data.width) || 0,
    height: Number(data.height) || 0,
    format: String(data.format ?? ""),
    bytes: Number(data.bytes) || 0,
  };
}

/** Best-effort deletion (also purges the CDN cache). Failures are logged, never thrown. */
export async function deleteAssets(publicIds: string[]): Promise<void> {
  if (publicIds.length === 0) return;
  let creds: ReturnType<typeof credentials>;
  try {
    creds = credentials();
  } catch (error) {
    console.error("[cloudinary] cannot delete assets:", error);
    return;
  }

  await Promise.all(
    [...new Set(publicIds)].map(async (publicId) => {
      try {
        const timestamp = Math.floor(Date.now() / 1000);
        const signature = await signParams({ invalidate: true, public_id: publicId, timestamp }, creds.apiSecret);
        const body = new URLSearchParams({
          public_id: publicId,
          invalidate: "true",
          timestamp: String(timestamp),
          api_key: creds.apiKey,
          signature,
        });
        const res = await fetch(`${apiUrl}/v1_1/${cloudName}/image/destroy`, { method: "POST", body, cache: "no-store" });
        if (!res.ok) console.error(`[cloudinary] destroy ${publicId} failed (${res.status})`);
      } catch (error) {
        console.error(`[cloudinary] destroy ${publicId} failed`, error);
      }
    }),
  );
}
