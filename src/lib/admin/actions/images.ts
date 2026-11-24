"use server";

import { authorizeManager } from "@/lib/admin/auth";
import { createUploadSignature, deleteAssets, getAsset } from "@/lib/cloudinary/server";
import {
  ALLOWED_FORMATS,
  MAX_UPLOAD_BYTES,
  isOwnedPublicId,
  isProductPublicId,
  productFolder,
  type UploadSignature,
} from "@/lib/cloudinary/shared";
import { isUuid, sanitizeText } from "@/lib/validation";
import { catalogChanged, toErrorResult } from "./shared";
import type { ActionResult } from "@/types/catalog";

const MAX_IMAGES_PER_PRODUCT = 30;

/** Short-lived signature so the manager's browser can upload straight to Cloudinary. */
export async function createProductUploadSignature(productId: string): Promise<ActionResult<UploadSignature>> {
  try {
    if (!isUuid(productId)) return { ok: false, error: "Invalid product." };
    const { supabase } = await authorizeManager();
    const { data, error } = await supabase.from("products").select("id").eq("id", productId).maybeSingle();
    if (error) throw error;
    if (!data) return { ok: false, error: "Product not found." };
    return { ok: true, data: await createUploadSignature(productFolder(productId)) };
  } catch (error) {
    return toErrorResult(error, "Could not start the upload.");
  }
}

/**
 * Record images that the browser has uploaded to Cloudinary. Every public ID must live in
 * this product's folder and is confirmed with Cloudinary (existence, format, size, dimensions)
 * before it is saved. If anything is wrong, the uploaded files are removed again.
 */
export async function registerProductImages(productId: string, publicIds: string[]): Promise<ActionResult> {
  if (
    !isUuid(productId) ||
    !Array.isArray(publicIds) ||
    publicIds.length === 0 ||
    publicIds.length > MAX_IMAGES_PER_PRODUCT ||
    !publicIds.every((id) => isProductPublicId(id, productId)) ||
    new Set(publicIds).size !== publicIds.length
  ) {
    return { ok: false, error: "Invalid upload request." };
  }

  const cleanup = async () => deleteAssets(publicIds);

  try {
    const { supabase } = await authorizeManager();

    const { data: product, error: productError } = await supabase
      .from("products")
      .select("id")
      .eq("id", productId)
      .maybeSingle();
    if (productError) throw productError;
    if (!product) {
      await cleanup();
      return { ok: false, error: "Product not found." };
    }

    const assets = await Promise.all(publicIds.map((id) => getAsset(id)));
    const invalid = assets.find(
      (asset) =>
        !asset ||
        asset.bytes > MAX_UPLOAD_BYTES ||
        !(ALLOWED_FORMATS as readonly string[]).includes(asset.format.toLowerCase()),
    );
    if (invalid !== undefined || assets.some((a) => a === null)) {
      await cleanup();
      return { ok: false, error: "Some uploads were missing, too large or not a supported image. Please try again." };
    }

    const { data: current, error: currentError } = await supabase
      .from("product_images")
      .select("sort_order, is_primary")
      .eq("product_id", productId);
    if (currentError) throw currentError;
    if (current.length + publicIds.length > MAX_IMAGES_PER_PRODUCT) {
      await cleanup();
      return { ok: false, error: `A product can have at most ${MAX_IMAGES_PER_PRODUCT} images.` };
    }

    const nextOrder = current.reduce((max, img) => Math.max(max, img.sort_order + 1), 0);
    const hasPrimary = current.some((img) => img.is_primary);

    const rows = assets.map((asset, index) => ({
      product_id: productId,
      public_id: asset!.publicId,
      width: asset!.width || null,
      height: asset!.height || null,
      format: asset!.format.toLowerCase().slice(0, 10) || null,
      bytes: asset!.bytes || null,
      alt_text: "", // empty = use the (current) product name
      sort_order: nextOrder + index,
      is_primary: !hasPrimary && index === 0,
    }));

    const { error } = await supabase.from("product_images").insert(rows);
    if (error) {
      await cleanup();
      throw error;
    }

    catalogChanged();
    return { ok: true, message: `${rows.length} image${rows.length === 1 ? "" : "s"} added.` };
  } catch (error) {
    return toErrorResult(error, "Could not save the uploaded images.");
  }
}

/** Remove uploads that never made it into the database (failed batch, replaced unsaved cover, ...). */
export async function discardUploadedAssets(publicIds: string[]): Promise<ActionResult> {
  try {
    if (!Array.isArray(publicIds) || publicIds.length > 100) return { ok: false, error: "Invalid request." };
    await authorizeManager();
    const owned = publicIds.filter(isOwnedPublicId);
    await deleteAssets(owned);
    return { ok: true };
  } catch (error) {
    return toErrorResult(error, "Could not remove the uploads.");
  }
}

export async function deleteProductImage(imageId: string): Promise<ActionResult> {
  try {
    if (!isUuid(imageId)) return { ok: false, error: "Invalid image." };
    const { supabase } = await authorizeManager();

    const { data: image, error: fetchError } = await supabase
      .from("product_images")
      .select("id, product_id, public_id, is_primary")
      .eq("id", imageId)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (!image) return { ok: false, error: "Image not found." };

    const { error } = await supabase.from("product_images").delete().eq("id", imageId);
    if (error) throw error;

    await deleteAssets([image.public_id]);

    // Promote the next image if the primary one was removed.
    if (image.is_primary) {
      const { data: next } = await supabase
        .from("product_images")
        .select("id")
        .eq("product_id", image.product_id)
        .order("sort_order")
        .limit(1)
        .maybeSingle();
      if (next) {
        const { error: rpcError } = await supabase.rpc("set_primary_product_image", { p_image_id: next.id });
        if (rpcError) throw rpcError;
      }
    }

    catalogChanged();
    return { ok: true, message: "Image removed." };
  } catch (error) {
    return toErrorResult(error, "Could not remove the image.");
  }
}

export async function setPrimaryImage(imageId: string): Promise<ActionResult> {
  try {
    if (!isUuid(imageId)) return { ok: false, error: "Invalid image." };
    const { supabase } = await authorizeManager();
    const { error } = await supabase.rpc("set_primary_product_image", { p_image_id: imageId });
    if (error) throw error;
    catalogChanged();
    return { ok: true, message: "Primary image updated." };
  } catch (error) {
    return toErrorResult(error, "Could not set the primary image.");
  }
}

export async function reorderProductImages(productId: string, imageIds: string[]): Promise<ActionResult> {
  try {
    if (
      !isUuid(productId) ||
      !Array.isArray(imageIds) ||
      imageIds.length > MAX_IMAGES_PER_PRODUCT ||
      !imageIds.every(isUuid) ||
      new Set(imageIds).size !== imageIds.length
    ) {
      return { ok: false, error: "Invalid image order." };
    }
    const { supabase } = await authorizeManager();
    const { error } = await supabase.rpc("reorder_product_images", {
      p_product_id: productId,
      p_image_ids: imageIds,
    });
    if (error) throw error;
    catalogChanged();
    return { ok: true };
  } catch (error) {
    return toErrorResult(error, "Could not reorder the images.");
  }
}

export async function updateImageAlt(imageId: string, altText: string): Promise<ActionResult> {
  try {
    if (!isUuid(imageId)) return { ok: false, error: "Invalid image." };
    const alt = sanitizeText(altText).slice(0, 200);
    const { supabase } = await authorizeManager();
    const { error } = await supabase.from("product_images").update({ alt_text: alt }).eq("id", imageId);
    if (error) throw error;
    catalogChanged();
    return { ok: true, message: "Alt text saved." };
  } catch (error) {
    return toErrorResult(error, "Could not update the alt text.");
  }
}
