import "server-only";
import { refresh, updateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/catalog/tags";
import { UnauthorizedError } from "@/lib/admin/auth";
import type { ActionResult } from "@/types/catalog";

/** Expire the public catalogue cache and refresh the dashboard view. */
export function catalogChanged() {
  updateTag(CATALOG_TAG);
  refresh();
}

/** Convert unexpected errors into a safe, user-facing ActionResult. */
export function toErrorResult(error: unknown, fallback = "Something went wrong. Please try again."): ActionResult<never> {
  if (error instanceof UnauthorizedError) return { ok: false, error: error.message };
  console.error("[admin action]", error);
  return { ok: false, error: fallback };
}

type PgError = { code?: string; message?: string; details?: string } | null;

export function isUniqueViolation(error: PgError) {
  return error?.code === "23505";
}

export function isForeignKeyViolation(error: PgError) {
  return error?.code === "23503";
}
