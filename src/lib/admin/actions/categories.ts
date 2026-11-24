"use server";

import { authorizeManager } from "@/lib/admin/auth";
import { createUploadSignature, deleteAssets, getAsset } from "@/lib/cloudinary/server";
import {
  ALLOWED_FORMATS,
  CATEGORY_FOLDER,
  MAX_UPLOAD_BYTES,
  isCategoryPublicId,
  type UploadSignature,
} from "@/lib/cloudinary/shared";
import { FieldErrors, isUuid, readInt, readSlug, readText } from "@/lib/validation";
import { catalogChanged, isUniqueViolation, toErrorResult } from "./shared";
import type { ActionResult } from "@/types/catalog";

export type CategoryFormState = ActionResult | null;

export async function createCategoryUploadSignature(): Promise<ActionResult<UploadSignature>> {
  try {
    await authorizeManager();
    return { ok: true, data: await createUploadSignature(CATEGORY_FOLDER) };
  } catch (error) {
    return toErrorResult(error, "Could not start the upload.");
  }
}

export async function saveCategory(_prev: CategoryFormState, formData: FormData): Promise<CategoryFormState> {
  try {
    const { supabase } = await authorizeManager();
    const errors = new FieldErrors();

    const idRaw = formData.get("id");
    const id = idRaw ? String(idRaw) : null;
    if (id && !isUuid(id)) return { ok: false, error: "Invalid category." };

    const name = readText(formData, "name", { label: "Name", required: true, max: 80 }, errors);
    const slug = readSlug(formData, "slug", name, errors);
    const description = readText(formData, "description", { label: "Description", max: 1000, multiline: true }, errors);
    const sortOrder = readInt(formData, "sort_order", errors, 0);

    // Cover image: "" removes it, otherwise a Cloudinary public_id from this app's category folder.
    const coverRaw = formData.get("cover_public_id");
    const cover = typeof coverRaw === "string" ? coverRaw.trim() : "";
    if (cover && !isCategoryPublicId(cover)) errors.add("cover_public_id", "Invalid cover image.");

    if (errors.hasErrors) {
      return { ok: false, error: "Please correct the highlighted fields.", fieldErrors: errors.errors };
    }

    let existingCover: string | null = null;
    if (id) {
      const { data: existing, error: existingError } = await supabase
        .from("categories")
        .select("cover_public_id")
        .eq("id", id)
        .maybeSingle();
      if (existingError) throw existingError;
      if (!existing) return { ok: false, error: "Category not found." };
      existingCover = existing.cover_public_id;
    }

    if (cover && cover !== existingCover) {
      const asset = await getAsset(cover);
      if (
        !asset ||
        asset.bytes > MAX_UPLOAD_BYTES ||
        !(ALLOWED_FORMATS as readonly string[]).includes(asset.format.toLowerCase())
      ) {
        return {
          ok: false,
          error: "Please correct the highlighted fields.",
          fieldErrors: { cover_public_id: "The cover image upload could not be verified. Please upload it again." },
        };
      }
    }

    const values = {
      name,
      slug,
      description: description || null,
      sort_order: sortOrder,
      cover_public_id: cover || null,
    };
    const { error } = id
      ? await supabase.from("categories").update(values).eq("id", id)
      : await supabase.from("categories").insert(values);

    if (error) {
      if (isUniqueViolation(error)) {
        return {
          ok: false,
          error: "Please correct the highlighted fields.",
          fieldErrors: { slug: "Another category already uses this URL slug." },
        };
      }
      throw error;
    }

    if (existingCover && existingCover !== cover) await deleteAssets([existingCover]);

    catalogChanged();
    return { ok: true, message: id ? "Category updated." : "Category created." };
  } catch (error) {
    return toErrorResult(error, "Could not save the category.");
  }
}

/** Deleting a category keeps its products; they become uncategorised. */
export async function deleteCategory(id: string): Promise<ActionResult> {
  try {
    if (!isUuid(id)) return { ok: false, error: "Invalid category." };
    const { supabase } = await authorizeManager();

    const { data: existing } = await supabase.from("categories").select("cover_public_id").eq("id", id).maybeSingle();
    const { error } = await supabase.from("categories").delete().eq("id", id);
    if (error) throw error;

    if (existing?.cover_public_id) await deleteAssets([existing.cover_public_id]);

    catalogChanged();
    return { ok: true, message: "Category deleted." };
  } catch (error) {
    return toErrorResult(error, "Could not delete the category.");
  }
}
