"use client";

import Image from "next/image";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus, LoaderCircle, Pencil, Trash, X } from "lucide-react";
import {
  createCategoryUploadSignature,
  deleteCategory,
  saveCategory,
  type CategoryFormState,
} from "@/lib/admin/actions/categories";
import { discardUploadedAssets } from "@/lib/admin/actions/images";
import { MAX_UPLOAD_BYTES, cloudinaryUrl } from "@/lib/cloudinary/shared";
import { ACCEPTED_IMAGE_TYPES, uploadToCloudinary } from "@/lib/cloudinary/upload-client";
import type { Category } from "@/types/catalog";
import { FieldError, FormMessage } from "./form-message";
import { SubmitButton } from "./submit-button";

type CategoryWithCount = Category & { productCount: number };

/**
 * Cover image picker. The file goes straight to Cloudinary; the chosen public_id travels
 * with the form (hidden input) and is verified and saved when the category is saved.
 */
function CoverField({
  savedCover,
  value,
  onChange,
  error,
}: {
  savedCover: string | null;
  value: string;
  onChange: (publicId: string) => void;
  error?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  /** Throw away a freshly uploaded cover that was never saved. */
  const dropUnsaved = async (publicId: string) => {
    if (publicId && publicId !== savedCover) await discardUploadedAssets([publicId]);
  };

  async function onFile(file: File | undefined) {
    if (!file) return;
    setProblem(null);
    if (!ACCEPTED_IMAGE_TYPES.includes(file.type) || file.size > MAX_UPLOAD_BYTES) {
      setProblem("Use a JPG, PNG, WebP or AVIF image under 10 MB.");
      return;
    }
    setBusy(true);
    try {
      const signed = await createCategoryUploadSignature();
      if (!signed.ok || !signed.data) throw new Error(signed.ok ? "Could not start the upload." : signed.error);
      const { publicId } = await uploadToCloudinary(signed.data, file);
      const previous = value;
      onChange(publicId);
      await dropUnsaved(previous);
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "Upload failed.");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="field-label">Cover image</span>
      <input type="hidden" name="cover_public_id" value={value} />
      <div className="flex items-center gap-4">
        <div className="relative flex h-24 w-36 shrink-0 items-center justify-center overflow-hidden rounded-md border border-sand bg-parchment text-stone">
          {value ? (
            <Image src={cloudinaryUrl(value)} alt="Cover preview" fill sizes="144px" className="object-cover" />
          ) : (
            <ImagePlus className="size-6" aria-hidden />
          )}
          {busy && (
            <span className="absolute inset-0 flex items-center justify-center bg-white/70">
              <LoaderCircle className="size-5 animate-spin" aria-label="Uploading" />
            </span>
          )}
        </div>
        <div className="space-y-2 text-sm">
          <button
            type="button"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-8 cursor-pointer items-center rounded-md border border-ink/20 px-3 hover:bg-ink/5 disabled:opacity-50"
          >
            {value ? "Replace image" : "Upload image"}
          </button>
          {value && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                const previous = value;
                onChange("");
                void dropUnsaved(previous);
              }}
              className="ml-2 inline-flex h-8 cursor-pointer items-center px-2 text-danger hover:underline disabled:opacity-50"
            >
              Remove
            </button>
          )}
          <p className="field-hint">JPG, PNG, WebP or AVIF, up to 10 MB. Shown on the homepage and category page.</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED_IMAGE_TYPES.join(",")}
          className="sr-only"
          aria-label="Upload category cover image"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
      </div>
      {(problem || error) && <p className="field-error">{problem ?? error}</p>}
    </div>
  );
}

export function CategoryForm({ category, onDone }: { category?: Category; onDone?: () => void }) {
  const [state, action] = useActionState<CategoryFormState, FormData>(saveCategory, null);
  const [cover, setCover] = useState(category?.cover_public_id ?? "");
  const [handled, setHandled] = useState<CategoryFormState>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // After a successful "add", clear the cover picker too (adjusted during render, not in an effect).
  if (state !== handled) {
    setHandled(state);
    if (state?.ok && !category) setCover("");
  }
  const errors = state && !state.ok ? state.fieldErrors ?? {} : {};
  const prefix = category ? `cat-${category.id}` : "cat-new";

  useEffect(() => {
    if (state?.ok) {
      if (category) onDone?.();
      else formRef.current?.reset();
    }
  }, [state, category, onDone]);

  return (
    <form ref={formRef} action={action} className="space-y-4">
      {category && <input type="hidden" name="id" value={category.id} />}
      {state && !state.ok && <FormMessage type="error">{state.error}</FormMessage>}
      {state?.ok && !category && state.message && <FormMessage type="success">{state.message}</FormMessage>}

      <div>
        <label htmlFor={`${prefix}-name`} className="field-label">Name *</label>
        <input id={`${prefix}-name`} name="name" required maxLength={80} defaultValue={category?.name} className="field-input" aria-invalid={Boolean(errors.name)} />
        <FieldError id={`${prefix}-name-error`} message={errors.name} />
      </div>
      <div>
        <label htmlFor={`${prefix}-slug`} className="field-label">URL slug</label>
        <input id={`${prefix}-slug`} name="slug" maxLength={100} defaultValue={category?.slug} placeholder="Generated from name" className="field-input" aria-invalid={Boolean(errors.slug)} />
        <FieldError id={`${prefix}-slug-error`} message={errors.slug} />
      </div>
      <div>
        <label htmlFor={`${prefix}-description`} className="field-label">Description</label>
        <textarea id={`${prefix}-description`} name="description" rows={3} maxLength={1000} defaultValue={category?.description ?? ""} className="field-input" />
        <FieldError id={`${prefix}-description-error`} message={errors.description} />
      </div>
      <CoverField
        savedCover={category?.cover_public_id ?? null}
        value={cover}
        onChange={setCover}
        error={errors.cover_public_id}
      />
      <div>
        <label htmlFor={`${prefix}-sort`} className="field-label">Sort order</label>
        <input id={`${prefix}-sort`} name="sort_order" type="number" step={1} defaultValue={category?.sort_order ?? 0} className="field-input w-28" />
        <FieldError id={`${prefix}-sort-error`} message={errors.sort_order} />
      </div>
      <div className="flex gap-2">
        <SubmitButton pendingLabel="Saving…">{category ? "Save" : "Add category"}</SubmitButton>
        {category && (
          <button type="button" onClick={onDone} className="inline-flex h-10 items-center gap-1 rounded-md px-3 text-sm hover:bg-ink/5">
            <X className="size-4" aria-hidden /> Cancel
          </button>
        )}
      </div>
    </form>
  );
}

export function CategoryList({ categories }: { categories: CategoryWithCount[] }) {
  const [editingId, setEditingId] = useState<string | null>(null);

  if (categories.length === 0) {
    return <p className="text-sm text-stone">No categories yet.</p>;
  }

  return (
    <ul className="divide-y divide-ink/10">
      {categories.map((category) =>
        editingId === category.id ? (
          <li key={category.id} className="py-4">
            <CategoryForm category={category} onDone={() => setEditingId(null)} />
          </li>
        ) : (
          <CategoryRow key={category.id} category={category} onEdit={() => setEditingId(category.id)} />
        ),
      )}
    </ul>
  );
}

function CategoryRow({ category, onEdit }: { category: CategoryWithCount; onEdit: () => void }) {
  const [pending, startTransition] = useTransition();

  const onDelete = () => {
    const note =
      category.productCount > 0
        ? `\n\n${category.productCount} product(s) will become uncategorised (they will not be deleted).`
        : "";
    if (!confirm(`Delete the category "${category.name}"?${note}`)) return;
    startTransition(async () => {
      const result = await deleteCategory(category.id);
      if (!result.ok) alert(result.error);
    });
  };

  return (
    <li className="flex items-start justify-between gap-4 py-4">
      <div className="flex min-w-0 items-start gap-4">
        <span className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-parchment text-stone">
          {category.cover_public_id ? (
            <Image src={cloudinaryUrl(category.cover_public_id)} alt="" fill sizes="56px" className="object-cover" />
          ) : (
            <ImagePlus className="size-5" aria-hidden />
          )}
        </span>
        <div className="min-w-0">
          <p className="font-medium">
            {category.name}{" "}
            <span className="text-xs font-normal text-stone">/categories/{category.slug}</span>
          </p>
          {category.description && <p className="mt-0.5 line-clamp-2 text-sm text-stone">{category.description}</p>}
          <p className="mt-1 text-xs text-stone">
            {category.productCount} {category.productCount === 1 ? "product" : "products"} · sort {category.sort_order}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {pending && <LoaderCircle className="size-4 animate-spin text-stone" aria-label="Deleting" />}
        <button type="button" onClick={onEdit} className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-ink/5" aria-label={`Edit ${category.name}`} title="Edit">
          <Pencil className="size-4" />
        </button>
        <button type="button" onClick={onDelete} disabled={pending} className="inline-flex size-8 cursor-pointer items-center justify-center rounded-md text-danger hover:bg-danger/10 disabled:opacity-50" aria-label={`Delete ${category.name}`} title="Delete">
          <Trash className="size-4" />
        </button>
      </div>
    </li>
  );
}
