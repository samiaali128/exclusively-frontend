"use server";

import { authorizeManager } from "@/lib/admin/auth";
import { createUploadSignature, deleteAssets, getAsset } from "@/lib/cloudinary/server";
import {
  ALLOWED_FORMATS,
  GALLERY_FOLDER,
  MAX_UPLOAD_BYTES,
  isGalleryPublicId,
  type UploadSignature,
} from "@/lib/cloudinary/shared";
import { GALLERY_BATCH, GALLERY_MAX } from "@/config/gallery";
import { isUuid, sanitizeText } from "@/lib/validation";
import { catalogChanged, toErrorResult } from "./shared";
import type { ActionResult } from "@/types/catalog";

/** Short-lived signature so the manager's browser can upload straight to the gallery folder. */
export async function createGalleryUploadSignature(): Promise<ActionResult<UploadSignature>> {
  try {
    await authorizeManager();
    return { ok: true, data: await createUploadSignature(GALLERY_FOLDER) };
  } catch (error) {
    return toErrorResult(error, "Could not start the upload.");
  }
}

/**
 * Record photos the browser has uploaded to Cloudinary. Each public ID must live in the gallery
 * folder and is confirmed with Cloudinary (existence, format, size) before it is saved.
 * On any problem the uploaded files are removed again.
 */
export async function registerGalleryImages(publicIds: string[]): Promise<ActionResult> {
  if (
    !Array.isArray(publicIds) ||
    publicIds.length === 0 ||
    publicIds.length > GALLERY_BATCH ||
    !publicIds.every(isGalleryPublicId) ||
    new Set(publicIds).size !== publicIds.length
  ) {
    return { ok: false, error: "Invalid upload request." };
  }

  const cleanup = async () => deleteAssets(publicIds);

  try {
    const { supabase } = await authorizeManager();

    const assets = await Promise.all(publicIds.map((id) => getAsset(id)));
    const bad = assets.some(
      (a) =>
        !a || a.bytes > MAX_UPLOAD_BYTES || !(ALLOWED_FORMATS as readonly string[]).includes(a.format.toLowerCase()),
    );
    if (bad) {
      await cleanup();
      return { ok: false, error: "Some uploads were missing, too large or not a supported image. Please try again." };
    }

    const { data: current, error: currentError } = await supabase.from("gallery_images").select("sort_order");
    if (currentError) throw currentError;
    if (current.length + publicIds.length > GALLERY_MAX) {
      await cleanup();
      return { ok: false, error: `The gallery can hold at most ${GALLERY_MAX} photos.` };
    }

    const nextOrder = current.reduce((max, r) => Math.max(max, r.sort_order + 1), 0);
    const rows = assets.map((asset, index) => ({
      public_id: asset!.publicId,
      width: asset!.width || null,
      height: asset!.height || null,
      format: asset!.format.toLowerCase().slice(0, 10) || null,
      bytes: asset!.bytes || null,
      sort_order: nextOrder + index,
    }));

    const { error } = await supabase.from("gallery_images").insert(rows);
    if (error) {
      await cleanup();
      throw error;
    }

    catalogChanged();
    return { ok: true, message: `${rows.length} photo${rows.length === 1 ? "" : "s"} added to the gallery.` };
  } catch (error) {
    return toErrorResult(error, "Could not save the uploaded photos.");
  }
}

export async function deleteGalleryImage(imageId: string): Promise<ActionResult> {
  try {
    if (!isUuid(imageId)) return { ok: false, error: "Invalid photo." };
    const { supabase } = await authorizeManager();

    const { data: image, error: fetchError } = await supabase
      .from("gallery_images")
      .select("id, public_id")
      .eq("id", imageId)
      .maybeSingle();
    if (fetchError) throw fetchError;
    if (!image) return { ok: false, error: "Photo not found." };

    const { error } = await supabase.from("gallery_images").delete().eq("id", imageId);
    if (error) throw error;
    await deleteAssets([image.public_id]);

    catalogChanged();
    return { ok: true, message: "Photo removed." };
  } catch (error) {
    return toErrorResult(error, "Could not remove the photo.");
  }
}

export async function reorderGalleryImages(imageIds: string[]): Promise<ActionResult> {
  try {
    if (
      !Array.isArray(imageIds) ||
      imageIds.length > GALLERY_MAX ||
      !imageIds.every(isUuid) ||
      new Set(imageIds).size !== imageIds.length
    ) {
      return { ok: false, error: "Invalid photo order." };
    }
    const { supabase } = await authorizeManager();
    const { error } = await supabase.rpc("reorder_gallery_images", { p_image_ids: imageIds });
    if (error) throw error;
    catalogChanged();
    return { ok: true };
  } catch (error) {
    return toErrorResult(error, "Could not reorder the photos.");
  }
}

export async function updateGalleryImage(imageId: string, title: string, label: string): Promise<ActionResult> {
  try {
    if (!isUuid(imageId)) return { ok: false, error: "Invalid photo." };
    const { supabase } = await authorizeManager();
    const { error } = await supabase
      .from("gallery_images")
      .update({ title: sanitizeText(title).slice(0, 120), label: sanitizeText(label).slice(0, 40) })
      .eq("id", imageId);
    if (error) throw error;
    catalogChanged();
    return { ok: true, message: "Details saved." };
  } catch (error) {
    return toErrorResult(error, "Could not save the details.");
  }
}
