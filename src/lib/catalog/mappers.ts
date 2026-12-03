import { cloudinaryUrl } from "@/lib/cloudinary/shared";
import type {
  CategorySummary,
  GalleryImage,
  GalleryImageRow,
  Product,
  ProductImage,
  ProductImageRow,
  ProductRow,
} from "@/types/catalog";

/** Columns selected for every product query (with category and images joined). */
export const PRODUCT_SELECT =
  "*, category:categories(id, name, slug, description, cover_public_id), images:product_images(*)" as const;

export type ProductQueryRow = ProductRow & {
  category: CategorySummary | null;
  images: ProductImageRow[] | null;
};

export function mapImage(row: ProductImageRow, productName: string): ProductImage {
  return {
    id: row.id,
    publicId: row.public_id,
    url: cloudinaryUrl(row.public_id),
    width: row.width,
    height: row.height,
    alt: row.alt_text || productName,
    altText: row.alt_text,
    sortOrder: row.sort_order,
    isPrimary: row.is_primary,
  };
}

export function mapProduct(row: ProductQueryRow): Product {
  const images = (row.images ?? [])
    .map((img) => mapImage(img, row.name))
    .sort((a, b) => a.sortOrder - b.sortOrder || a.id.localeCompare(b.id));

  const primary = images.find((img) => img.isPrimary) ?? images[0] ?? null;
  // Primary image always leads the gallery.
  const ordered = primary ? [primary, ...images.filter((img) => img.id !== primary.id)] : images;

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    shortDescription: row.short_description,
    description: row.description,
    price: row.price === null ? null : Number(row.price),
    isFeatured: row.is_featured,
    isPublished: row.is_published,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    category: row.category,
    images: ordered,
    primaryImage: primary,
  };
}

export function mapGalleryImage(row: GalleryImageRow): GalleryImage {
  return {
    id: row.id,
    publicId: row.public_id,
    url: cloudinaryUrl(row.public_id),
    width: row.width,
    height: row.height,
    title: row.title,
    label: row.label,
    sortOrder: row.sort_order,
  };
}
