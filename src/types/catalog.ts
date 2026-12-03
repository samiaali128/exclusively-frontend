import type { Tables } from "./database";

export type Category = Tables<"categories">;
export type ProductRow = Tables<"products">;
export type ProductImageRow = Tables<"product_images">;
export type GalleryImageRow = Tables<"gallery_images">;

/** A photo uploaded by the manager for the public masonry gallery. */
export type GalleryImage = {
  id: string;
  publicId: string;
  /** Base Cloudinary delivery URL (transformations are added by the image loader). */
  url: string;
  width: number | null;
  height: number | null;
  title: string;
  label: string;
  sortOrder: number;
};

export type ProductImage = {
  id: string;
  /** Cloudinary public_id. */
  publicId: string;
  /** Base Cloudinary delivery URL (transformations are added by the image loader). */
  url: string;
  width: number | null;
  height: number | null;
  /** Alt text to render (falls back to the product name). */
  alt: string;
  /** Alt text as stored; empty means "use the product name". */
  altText: string;
  sortOrder: number;
  isPrimary: boolean;
};

export type CategorySummary = Pick<Category, "id" | "name" | "slug" | "description" | "cover_public_id">;

/** Product as rendered on the public site and in the dashboard. */
export type Product = {
  id: string;
  name: string;
  slug: string;
  shortDescription: string;
  description: string;
  price: number | null;
  isFeatured: boolean;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
  category: CategorySummary | null;
  images: ProductImage[];
  primaryImage: ProductImage | null;
};

export type ActionResult<T = undefined> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };
