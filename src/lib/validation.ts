/**
 * Small, dependency-free input validation & sanitization helpers used by
 * Server Actions. The database enforces the same constraints as a backstop.
 */

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const SLUG_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

/** Remove control characters (except newlines/tabs) and normalise whitespace. */
export function sanitizeText(value: unknown, { multiline = false } = {}): string {
  if (typeof value !== "string") return "";
  let text = value.normalize("NFC").replace(/\r\n?/g, "\n");
  text = text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "");
  if (multiline) {
    return text
      .split("\n")
      .map((line) => line.replace(/[ \t]+$/g, ""))
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }
  return text.replace(/\s+/g, " ").trim();
}

export function slugify(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 150)
    .replace(/-+$/g, "");
}

export class FieldErrors {
  readonly errors: Record<string, string> = {};
  add(field: string, message: string) {
    this.errors[field] ??= message;
  }
  get hasErrors() {
    return Object.keys(this.errors).length > 0;
  }
}

type TextRule = { label: string; required?: boolean; max: number; multiline?: boolean };

export function readText(form: FormData, field: string, rule: TextRule, errors: FieldErrors) {
  const value = sanitizeText(form.get(field), { multiline: rule.multiline });
  if (rule.required && !value) errors.add(field, `${rule.label} is required.`);
  if (value.length > rule.max) {
    errors.add(field, `${rule.label} must be ${rule.max} characters or fewer.`);
  }
  return value;
}

export function readSlug(form: FormData, field: string, fallbackFrom: string, errors: FieldErrors) {
  const raw = sanitizeText(form.get(field));
  const slug = slugify(raw || fallbackFrom);
  if (!slug) errors.add(field, "A URL slug is required.");
  else if (!SLUG_RE.test(slug)) errors.add(field, "Use lowercase letters, numbers and hyphens.");
  return slug;
}

export function readBoolean(form: FormData, field: string) {
  const value = form.get(field);
  return value === "on" || value === "true" || value === "1";
}

export function readPrice(form: FormData, field: string, errors: FieldErrors): number | null {
  const raw = sanitizeText(form.get(field)).replace(/[,\s]/g, "");
  if (!raw) return null;
  if (!/^\d{1,10}(\.\d{1,2})?$/.test(raw)) {
    errors.add(field, "Enter a valid price (e.g. 1250 or 1250.00), or leave blank.");
    return null;
  }
  return Number(raw);
}

export function readOptionalUuid(form: FormData, field: string, errors: FieldErrors) {
  const raw = form.get(field);
  if (raw === null || raw === "") return null;
  if (!isUuid(raw)) {
    errors.add(field, "Invalid selection.");
    return null;
  }
  return raw;
}

export function readInt(form: FormData, field: string, errors: FieldErrors, fallback = 0) {
  const raw = sanitizeText(form.get(field));
  if (!raw) return fallback;
  if (!/^-?\d{1,6}$/.test(raw)) {
    errors.add(field, "Enter a whole number.");
    return fallback;
  }
  return Number(raw);
}
