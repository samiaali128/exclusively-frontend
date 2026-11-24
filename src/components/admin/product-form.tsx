"use client";

import { useActionState, useState } from "react";
import { saveProduct, type ProductFormState } from "@/lib/admin/actions/products";
import { slugify } from "@/lib/validation";
import type { Category, Product } from "@/types/catalog";
import { FieldError, FormMessage } from "./form-message";
import { SubmitButton } from "./submit-button";
import { Panel } from "./admin-page-header";

export function ProductForm({ product, categories }: { product?: Product; categories: Category[] }) {
  const [state, action] = useActionState<ProductFormState, FormData>(saveProduct, null);
  const [name, setName] = useState(product?.name ?? "");
  const [slug, setSlug] = useState(product?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(Boolean(product));
  const errors = state && !state.ok ? state.fieldErrors ?? {} : {};

  const err = (field: string) =>
    errors[field] ? { "aria-invalid": true as const, "aria-describedby": `${field}-error` } : {};

  return (
    <form action={action} className="grid gap-6 xl:grid-cols-[1fr_320px]">
      {product && <input type="hidden" name="id" value={product.id} />}

      <div className="space-y-6">
        {state && !state.ok && <FormMessage type="error">{state.error}</FormMessage>}
        {state?.ok && state.message && <FormMessage type="success">{state.message}</FormMessage>}

        <Panel title="Details">
          <div className="space-y-5">
            <div>
              <label htmlFor="name" className="field-label">Name *</label>
              <input
                id="name"
                name="name"
                required
                maxLength={150}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!slugTouched) setSlug(slugify(e.target.value));
                }}
                className="field-input"
                {...err("name")}
              />
              <FieldError id="name-error" message={errors.name} />
            </div>

            <div>
              <label htmlFor="slug" className="field-label">URL slug *</label>
              <div className="flex items-center rounded-md border border-sand bg-ivory text-sm">
                <span className="pl-3 text-stone">/products/</span>
                <input
                  id="slug"
                  name="slug"
                  maxLength={160}
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value.toLowerCase());
                  }}
                  onBlur={() => setSlug((s) => slugify(s))}
                  className="field-input border-0 bg-white"
                  pattern="[a-z0-9]+(-[a-z0-9]+)*"
                  {...err("slug")}
                />
              </div>
              <p className="field-hint">Lowercase letters, numbers and hyphens. Changing it changes the page address.</p>
              <FieldError id="slug-error" message={errors.slug} />
            </div>

            <div>
              <label htmlFor="short_description" className="field-label">Short description</label>
              <textarea
                id="short_description"
                name="short_description"
                rows={2}
                maxLength={300}
                defaultValue={product?.shortDescription}
                className="field-input"
                {...err("short_description")}
              />
              <p className="field-hint">Shown on product cards and used for search engine descriptions (max 300 characters).</p>
              <FieldError id="short_description-error" message={errors.short_description} />
            </div>

            <div>
              <label htmlFor="description" className="field-label">Detailed description</label>
              <textarea
                id="description"
                name="description"
                rows={10}
                maxLength={10000}
                defaultValue={product?.description}
                className="field-input"
                {...err("description")}
              />
              <p className="field-hint">Plain text. Leave a blank line between paragraphs.</p>
              <FieldError id="description-error" message={errors.description} />
            </div>
          </div>
        </Panel>
      </div>

      <div className="space-y-6">
        <Panel title="Visibility">
          <div className="space-y-4">
            <Toggle name="is_published" label="Published" hint="Visible on the public website." defaultChecked={product?.isPublished ?? false} />
            <Toggle name="is_featured" label="Featured" hint="Highlighted on the homepage." defaultChecked={product?.isFeatured ?? false} />
          </div>
        </Panel>

        <Panel title="Organisation">
          <div className="space-y-5">
            <div>
              <label htmlFor="category_id" className="field-label">Category</label>
              <select id="category_id" name="category_id" defaultValue={product?.category?.id ?? ""} className="field-input" {...err("category_id")}>
                <option value="">Uncategorised</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <FieldError id="category_id-error" message={errors.category_id} />
            </div>
            <div>
              <label htmlFor="price" className="field-label">Price (optional)</label>
              <input
                id="price"
                name="price"
                inputMode="decimal"
                placeholder="Leave blank for “Price on request”"
                defaultValue={product?.price ?? ""}
                className="field-input"
                {...err("price")}
              />
              <FieldError id="price-error" message={errors.price} />
            </div>
          </div>
        </Panel>

        <SubmitButton className="w-full" pendingLabel="Saving…">
          {product ? "Save changes" : "Create product"}
        </SubmitButton>
        {!product && (
          <p className="text-center text-xs text-stone">You can upload images after creating the product.</p>
        )}
      </div>
    </form>
  );
}

function Toggle({ name, label, hint, defaultChecked }: { name: string; label: string; hint: string; defaultChecked: boolean }) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-1 size-4 accent-moss" />
      <span>
        <span className="block text-sm font-medium">{label}</span>
        <span className="block text-xs text-stone">{hint}</span>
      </span>
    </label>
  );
}
