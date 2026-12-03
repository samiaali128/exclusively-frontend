/**
 * Cloudinary helpers that are safe on the server AND in the browser
 * (no secrets here: only the public cloud name and delivery host).
 */

export const CLOUDINARY_ROOT_FOLDER = "exclusively-taxidermy";
export const CATEGORY_FOLDER = `${CLOUDINARY_ROOT_FOLDER}/categories`;
export const GALLERY_FOLDER = `${CLOUDINARY_ROOT_FOLDER}/gallery`;
export const ALLOWED_FORMATS = ["jpg", "jpeg", "png", "webp", "avif"] as const;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || "";
export const deliveryUrl = (process.env.NEXT_PUBLIC_CLOUDINARY_DELIVERY_URL || "https://res.cloudinary.com").replace(
  /\/+$/,
  "",
);
export const isCloudinaryConfigured = Boolean(cloudName);

export const productFolder = (productId: string) => `${CLOUDINARY_ROOT_FOLDER}/products/${productId}`;

/** Public IDs this app is allowed to create or delete. */
const OWNED_PUBLIC_ID = new RegExp(
  `^${CLOUDINARY_ROOT_FOLDER}/(products/[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|categories|gallery)/[A-Za-z0-9_-]{1,100}$`,
  "i",
);

export function isOwnedPublicId(value: unknown): value is string {
  return typeof value === "string" && value.length <= 300 && OWNED_PUBLIC_ID.test(value);
}

export function isProductPublicId(value: unknown, productId: string): value is string {
  return isOwnedPublicId(value) && value.startsWith(`${productFolder(productId)}/`);
}

export function isCategoryPublicId(value: unknown): value is string {
  return isOwnedPublicId(value) && value.startsWith(`${CATEGORY_FOLDER}/`);
}

export function isGalleryPublicId(value: unknown): value is string {
  return isOwnedPublicId(value) && value.startsWith(`${GALLERY_FOLDER}/`);
}

/**
 * Delivery URL for an asset. With no transformation this is the "base" URL that
 * next/image receives; the loader ({@link ./loader}) adds f_auto,q_auto and width.
 */
export function cloudinaryUrl(publicId: string, transformation?: string): string {
  const path = publicId.split("/").map(encodeURIComponent).join("/");
  return `${deliveryUrl}/${cloudName}/image/upload/${transformation ? `${transformation}/` : ""}${path}`;
}

/** Shape returned to the browser so it can upload straight to Cloudinary. */
export type UploadSignature = {
  uploadUrl: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
};
