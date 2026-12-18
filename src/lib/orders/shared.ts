/**
 * Order constants and helpers shared by the public order form and the dashboard.
 * The database checks the same values (see supabase/migrations/20261218000000_orders.sql).
 */

export const PAYMENT_METHODS = [
  { value: "bank_transfer", label: "Bank transfer", hint: "We send our bank details once your order is confirmed." },
  { value: "mobile_wallet", label: "JazzCash / Easypaisa", hint: "We send our wallet number once your order is confirmed." },
  { value: "cash_on_delivery", label: "Cash on delivery", hint: "Pay when your piece is delivered." },
  { value: "pay_in_person", label: "Pay in person", hint: "Pay when you collect or view the piece." },
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number]["value"];

export const ORDER_STATUSES = [
  { value: "new", label: "New", className: "bg-brass/15 text-[#7a5f33]" },
  { value: "confirmed", label: "Confirmed", className: "bg-moss/10 text-moss" },
  { value: "paid", label: "Paid", className: "bg-success/10 text-success" },
  { value: "dispatched", label: "Dispatched", className: "bg-sky-100 text-sky-800" },
  { value: "completed", label: "Completed", className: "bg-success/15 text-success" },
  { value: "cancelled", label: "Cancelled", className: "bg-sand text-charcoal" },
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number]["value"];

export const MAX_ORDER_ITEMS = 10;
export const MAX_ITEM_QUANTITY = 20;

export function paymentLabel(value: string): string {
  return PAYMENT_METHODS.find((m) => m.value === value)?.label ?? value;
}

export function statusInfo(value: string) {
  return ORDER_STATUSES.find((s) => s.value === value) ?? { value, label: value, className: "bg-sand text-charcoal" };
}

export function isPaymentMethod(value: unknown): value is PaymentMethod {
  return PAYMENT_METHODS.some((m) => m.value === value);
}

export function isOrderStatus(value: unknown): value is OrderStatus {
  return ORDER_STATUSES.some((s) => s.value === value);
}

/** Keep digits and a leading "+", e.g. "0300 123-4567" -> "03001234567". */
export function normalizePhone(value: string): string {
  const trimmed = value.trim();
  const digits = trimmed.replace(/\D/g, "");
  return trimmed.startsWith("+") ? `+${digits}` : digits;
}

export function isValidPhone(value: string): boolean {
  return /^\+?[0-9]{7,15}$/.test(value);
}

/**
 * Digits for a wa.me link. Pakistani local numbers (03xx xxxxxxx) become 923xxxxxxxxx;
 * numbers with a "+" keep their country code. Returns null when we cannot tell.
 */
export function whatsappDigits(phone: string): string | null {
  if (phone.startsWith("+")) return phone.slice(1);
  if (/^03\d{9}$/.test(phone)) return `92${phone.slice(1)}`;
  if (/^92\d{10}$/.test(phone)) return phone;
  return null;
}

export type OrderItem = {
  id: string;
  productId: string | null;
  productName: string;
  productSlug: string;
  unitPrice: number | null;
  quantity: number;
};

export type Order = {
  id: string;
  orderNumber: number;
  status: string;
  customerName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  notes: string;
  paymentMethod: string;
  currency: string;
  total: number | null;
  managerNotes: string;
  createdAt: string;
  updatedAt: string;
  items: OrderItem[];
};
