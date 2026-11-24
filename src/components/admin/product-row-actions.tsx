"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Eye, EyeOff, ExternalLink, LoaderCircle, Pencil, Star, Trash } from "lucide-react";
import { deleteProduct, setProductFlag } from "@/lib/admin/actions/products";

type Props = {
  product: { id: string; name: string; slug: string; isPublished: boolean; isFeatured: boolean };
  /** Return to the product list after deleting (used on the edit page). */
  redirectAfterDelete?: boolean;
  showEdit?: boolean;
};

const iconBtn =
  "inline-flex size-8 items-center justify-center rounded-md text-charcoal hover:bg-ink/5 disabled:opacity-50 cursor-pointer";

export function ProductRowActions({ product, redirectAfterDelete, showEdit = true }: Props) {
  const [pending, startTransition] = useTransition();

  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, after?: () => void) =>
    startTransition(async () => {
      const result = await fn();
      if (!result.ok) alert(result.error ?? "Something went wrong.");
      else after?.();
    });

  const onDelete = () => {
    if (!confirm(`Delete "${product.name}" and all of its images? This cannot be undone.`)) return;
    run(() => deleteProduct(product.id, { redirectToList: redirectAfterDelete }));
  };

  return (
    <div className="flex items-center justify-end gap-1">
      {pending && <LoaderCircle className="size-4 animate-spin text-stone" aria-label="Saving" />}
      <button
        type="button"
        className={iconBtn}
        disabled={pending}
        onClick={() => run(() => setProductFlag(product.id, "is_published", !product.isPublished))}
        title={product.isPublished ? "Unpublish" : "Publish"}
        aria-label={product.isPublished ? `Unpublish ${product.name}` : `Publish ${product.name}`}
      >
        {product.isPublished ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
      <button
        type="button"
        className={iconBtn}
        disabled={pending}
        onClick={() => run(() => setProductFlag(product.id, "is_featured", !product.isFeatured))}
        title={product.isFeatured ? "Remove from featured" : "Mark as featured"}
        aria-label={product.isFeatured ? `Remove ${product.name} from featured` : `Feature ${product.name}`}
        aria-pressed={product.isFeatured}
      >
        <Star className={`size-4 ${product.isFeatured ? "fill-brass text-brass" : ""}`} />
      </button>
      {showEdit && (
        <Link href={`/admin/products/${product.id}`} className={iconBtn} title="Edit" aria-label={`Edit ${product.name}`}>
          <Pencil className="size-4" />
        </Link>
      )}
      {product.isPublished && (
        <a
          href={`/products/${product.slug}`}
          target="_blank"
          rel="noopener noreferrer"
          className={iconBtn}
          title="View on website"
          aria-label={`View ${product.name} on website`}
        >
          <ExternalLink className="size-4" />
        </a>
      )}
      <button
        type="button"
        className={`${iconBtn} text-danger hover:bg-danger/10`}
        disabled={pending}
        onClick={onDelete}
        title="Delete"
        aria-label={`Delete ${product.name}`}
      >
        <Trash className="size-4" />
      </button>
    </div>
  );
}
