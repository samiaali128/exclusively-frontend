"use server";

import { redirect } from "next/navigation";
import { authorizeManager } from "@/lib/admin/auth";
import { deleteAssets } from "@/lib/cloudinary/server";
import {
  FieldErrors,
  isUuid,
  readBoolean,
  readOptionalUuid,
  readPrice,
  readSlug,
  readText,
} from "@/lib/validation";
import { refresh, updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog/tags";
import { catalogChanged, isForeignKeyViolation, isUniqueViolation, toErrorResult } from "./shared";
import type { ActionResult } from "@/types/catalog";

export type ProductFormState = ActionResult<{ id: string }> | null;

/** Create (no id) or update (with id) a product from the dashboard form. */
export async function saveProduct(_prev: ProductFormState, formData: FormData): Promise<ProductFormState> {
  let createdId: string | null = null;

  try {
    const { supabase } = await authorizeManager();
    const errors = new FieldErrors();

    const idRaw = formData.get("id");
    const id = idRaw ? String(idRaw) : null;
    if (id && !isUuid(id)) return { ok: false, error: "Invalid product." };

    const name = readText(formData, "name", { label: "Name", required: true, max: 150 }, errors);
    const slug = readSlug(formData, "slug", name, errors);
    const shortDescription = readText(
      formData,
      "short_description",
      { label: "Short description", max: 300 },
      errors,
    );
    const description = readText(
      formData,
      "description",
      { label: "Description", max: 10000, multiline: true },
      errors,
    );
    const categoryId = readOptionalUuid(formData, "category_id", errors);
    const price = readPrice(formData, "price", errors);
    const isFeatured = readBoolean(formData, "is_featured");
    const isPublished = readBoolean(formData, "is_published");

    if (errors.hasErrors) {
      return { ok: false, error: "Please correct the highlighted fields.", fieldErrors: errors.errors };
    }

    const values = {
      name,
      slug,
      short_description: shortDescription,
      description,
      category_id: categoryId,
      price,
      is_featured: isFeatured,
      is_published: isPublished,
    };

    const result = id
      ? await supabase.from("products").update(values).eq("id", id).select("id").single()
      : await supabase.from("products").insert(values).select("id").single();

    if (result.error) {
      if (isUniqueViolation(result.error)) {
        return {
          ok: false,
          error: "Please correct the highlighted fields.",
          fieldErrors: { slug: "Another product already uses this URL slug." },
        };
      }
      if (isForeignKeyViolation(result.error)) {
        return { ok: false, error: "The selected category no longer exists.", fieldErrors: { category_id: "Choose another category." } };
      }
      throw result.error;
    }

    catalogChanged();
    if (id) return { ok: true, data: { id }, message: "Product saved." };
    createdId = result.data.id;
  } catch (error) {
    return toErrorResult(error, "Could not save the product.");
  }

  redirect(`/admin/products/${createdId}?created=1`);
}

export async function setProductFlag(
  id: string,
  flag: "is_published" | "is_featured",
  value: boolean,
): Promise<ActionResult> {
  try {
    if (!isUuid(id) || (flag !== "is_published" && flag !== "is_featured")) {
      return { ok: false, error: "Invalid request." };
    }
    const { supabase } = await authorizeManager();
    const { error } = await supabase
      .from("products")
      .update(flag === "is_published" ? { is_published: Boolean(value) } : { is_featured: Boolean(value) })
      .eq("id", id);
    if (error) throw error;
    catalogChanged();
    return { ok: true };
  } catch (error) {
    return toErrorResult(error, "Could not update the product.");
  }
}

export async function deleteProduct(id: string, options: { redirectToList?: boolean } = {}): Promise<ActionResult> {
  const result = await deleteProductInternal(id);
  if (result.ok && options.redirectToList === true) redirect("/admin/products");
  if (result.ok) refresh();
  return result;
}

async function deleteProductInternal(id: string): Promise<ActionResult> {
  try {
    if (!isUuid(id)) return { ok: false, error: "Invalid product." };
    const { supabase } = await authorizeManager();

    const { data: images, error: imagesError } = await supabase
      .from("product_images")
      .select("public_id")
      .eq("product_id", id);
    if (imagesError) throw imagesError;

    const { error } = await supabase.from("products").delete().eq("id", id);
    if (error) throw error;

    // Remove the Cloudinary files after the row is gone (image rows cascade).
    await deleteAssets((images ?? []).map((img) => img.public_id));

    updateTag(CATALOG_TAG);
    return { ok: true, message: "Product deleted." };
  } catch (error) {
    return toErrorResult(error, "Could not delete the product.");
  }
}
