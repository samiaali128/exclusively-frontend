"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { CircleCheck, Feather, LoaderCircle, Plus, Trash } from "lucide-react";
import { placeOrder, type PlaceOrderState } from "@/lib/orders/actions";
import { MAX_ITEM_QUANTITY, MAX_ORDER_ITEMS, PAYMENT_METHODS } from "@/lib/orders/shared";
import { formatPrice } from "@/lib/format";
import { buttonClasses } from "@/components/ui/button";
import { FieldError, FormMessage } from "@/components/admin/form-message";
import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-icon";

export type OrderableProduct = {
  id: string;
  name: string;
  slug: string;
  categoryName: string;
  price: number | null;
  imageUrl: string | null;
};

type Row = { key: number; productId: string; quantity: number };

type Props = {
  products: OrderableProduct[];
  initialProductId: string | null;
  currency: string;
  locale: string;
  whatsappNumber: string;
  siteName: string;
};

const emptyDetails = { customer_name: "", phone: "", email: "", city: "", address: "", notes: "", payment_method: "" };

export function OrderForm({ products, initialProductId, currency, locale, whatsappNumber, siteName }: Props) {
  const [state, action, pending] = useActionState<PlaceOrderState, FormData>(placeOrder, null);
  const [rows, setRows] = useState<Row[]>([{ key: 0, productId: initialProductId ?? "", quantity: 1 }]);
  const [nextKey, setNextKey] = useState(1);
  const [details, setDetails] = useState(emptyDetails);
  const formId = useId();

  const byId = new Map(products.map((p) => [p.id, p]));
  const money = (value: number) => formatPrice(value, { currency, locale }) ?? String(value);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const err = (field: string) =>
    errors[field] ? { "aria-invalid": true as const, "aria-describedby": `${formId}-${field}-error` } : {};

  // Group the dropdown by category, keeping the catalogue order.
  const groups = new Map<string, OrderableProduct[]>();
  for (const p of products) groups.set(p.categoryName, [...(groups.get(p.categoryName) ?? []), p]);

  const chosen = rows.map((r) => ({ row: r, product: byId.get(r.productId) ?? null })).filter((c) => c.product);
  const priced = chosen.filter((c) => c.product!.price !== null);
  const total = priced.reduce((sum, c) => sum + c.product!.price! * c.row.quantity, 0);
  const hasUnpriced = chosen.some((c) => c.product!.price === null);

  const updateRow = (key: number, patch: Partial<Row>) =>
    setRows((current) => current.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const setField = (name: keyof typeof emptyDetails) => (e: { target: { value: string } }) =>
    setDetails((d) => ({ ...d, [name]: e.target.value }));

  if (state?.ok) {
    const message = `Hello ${siteName}, I have just placed order #${state.orderNumber} on your website.`;
    const whatsappHref = whatsappNumber ? `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(message)}` : null;
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-success/20 bg-white p-8 text-center shadow-sm sm:p-10" role="status">
        <CircleCheck className="mx-auto size-12 text-success" aria-hidden />
        <h2 className="mt-4 text-3xl">Thank you, your order is in</h2>
        <p className="mt-2 text-lg">
          Order number <strong>#{state.orderNumber}</strong>
        </p>
        <p className="mt-4 leading-relaxed text-stone">
          We will check availability and contact you on WhatsApp to confirm the order, the final price, delivery and
          payment details. No payment has been taken.
        </p>
        <div className="mt-8 flex flex-col items-center gap-3">
          {whatsappHref && (
            <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "whatsapp", size: "lg" })}>
              <WhatsAppIcon className="size-5" /> Send my order number on WhatsApp
            </a>
          )}
          <Link href="/products" className={buttonClasses({ variant: "outline" })}>
            Back to the collection
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[1fr_340px]" noValidate>
      <div className="space-y-8">
        {state && !state.ok && <FormMessage type="error">{state.error}</FormMessage>}

        {/* Honeypot for bots: hidden from people and screen readers. */}
        <div className="hidden" aria-hidden>
          <label>
            Website <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7" aria-labelledby={`${formId}-pieces`}>
          <h2 id={`${formId}-pieces`} className="text-2xl">1. Your pieces</h2>
          <p className="mt-1 text-sm text-stone">Choose the piece you discussed with us. You can add more than one.</p>

          <ul className="mt-5 space-y-4">
            {rows.map((row, index) => {
              const product = byId.get(row.productId);
              return (
                <li key={row.key} className="flex flex-wrap items-end gap-3 rounded-xl border border-ink/10 bg-parchment/60 p-3 sm:flex-nowrap">
                  <span className="relative size-16 shrink-0 overflow-hidden rounded-lg bg-sand">
                    {product?.imageUrl ? (
                      <Image src={product.imageUrl} alt="" fill sizes="64px" className="object-cover" />
                    ) : (
                      <Feather className="m-5 size-6 text-stone" aria-hidden />
                    )}
                  </span>
                  <div className="min-w-0 flex-1 basis-56">
                    <label htmlFor={`${formId}-product-${row.key}`} className="field-label">
                      Piece {rows.length > 1 ? index + 1 : ""} *
                    </label>
                    <select
                      id={`${formId}-product-${row.key}`}
                      name="product_id"
                      value={row.productId}
                      onChange={(e) => updateRow(row.key, { productId: e.target.value })}
                      className="field-input"
                      {...err("items")}
                    >
                      <option value="">Choose a piece…</option>
                      {[...groups].map(([category, list]) => (
                        <optgroup key={category} label={category}>
                          {list.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.name} ({p.price === null ? "price on request" : money(p.price)})
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                  <div className="w-24">
                    <label htmlFor={`${formId}-qty-${row.key}`} className="field-label">Quantity</label>
                    <input
                      id={`${formId}-qty-${row.key}`}
                      name="quantity"
                      type="number"
                      min={1}
                      max={MAX_ITEM_QUANTITY}
                      inputMode="numeric"
                      value={row.quantity}
                      onChange={(e) =>
                        updateRow(row.key, { quantity: Math.min(MAX_ITEM_QUANTITY, Math.max(1, Number(e.target.value) || 1)) })
                      }
                      className="field-input"
                    />
                  </div>
                  {rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setRows((current) => current.filter((r) => r.key !== row.key))}
                      className="inline-flex size-10 items-center justify-center rounded-md text-danger hover:bg-danger/10"
                      aria-label={`Remove piece ${index + 1}`}
                      title="Remove"
                    >
                      <Trash className="size-4" />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <FieldError id={`${formId}-items-error`} message={errors.items} />

          {rows.length < MAX_ORDER_ITEMS && (
            <button
              type="button"
              onClick={() => {
                setRows((current) => [...current, { key: nextKey, productId: "", quantity: 1 }]);
                setNextKey((k) => k + 1);
              }}
              className={buttonClasses({ variant: "outline", className: "mt-4" })}
            >
              <Plus className="size-4" aria-hidden /> Add another piece
            </button>
          )}
        </section>

        <section className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7" aria-labelledby={`${formId}-details`}>
          <h2 id={`${formId}-details`} className="text-2xl">2. Your details</h2>
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <Field id={`${formId}-name`} label="Full name *" error={errors.customer_name} errorId={`${formId}-customer_name-error`}>
              <input id={`${formId}-name`} name="customer_name" required maxLength={100} autoComplete="name" value={details.customer_name} onChange={setField("customer_name")} className="field-input" {...err("customer_name")} />
            </Field>
            <Field id={`${formId}-phone`} label="WhatsApp number *" hint="We confirm your order on this number." error={errors.phone} errorId={`${formId}-phone-error`}>
              <input id={`${formId}-phone`} name="phone" type="tel" required maxLength={20} autoComplete="tel" placeholder="0300 1234567" value={details.phone} onChange={setField("phone")} className="field-input" {...err("phone")} />
            </Field>
            <Field id={`${formId}-email`} label="Email (optional)" error={errors.email} errorId={`${formId}-email-error`}>
              <input id={`${formId}-email`} name="email" type="email" maxLength={254} autoComplete="email" value={details.email} onChange={setField("email")} className="field-input" {...err("email")} />
            </Field>
            <Field id={`${formId}-city`} label="City *" error={errors.city} errorId={`${formId}-city-error`}>
              <input id={`${formId}-city`} name="city" required maxLength={80} autoComplete="address-level2" value={details.city} onChange={setField("city")} className="field-input" {...err("city")} />
            </Field>
            <div className="sm:col-span-2">
              <Field id={`${formId}-address`} label="Delivery address *" error={errors.address} errorId={`${formId}-address-error`}>
                <textarea id={`${formId}-address`} name="address" required rows={3} maxLength={500} autoComplete="street-address" value={details.address} onChange={setField("address")} className="field-input" {...err("address")} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field id={`${formId}-notes`} label="Notes (optional)" hint="Anything we should know, such as a delivery time or a question about the piece." error={errors.notes} errorId={`${formId}-notes-error`}>
                <textarea id={`${formId}-notes`} name="notes" rows={3} maxLength={1000} value={details.notes} onChange={setField("notes")} className="field-input" {...err("notes")} />
              </Field>
            </div>
          </div>
        </section>

        <fieldset
          className="rounded-2xl border border-ink/10 bg-white p-5 shadow-sm sm:p-7"
          aria-describedby={errors.payment_method ? `${formId}-payment_method-error` : undefined}
        >
          <legend className="sr-only">Payment method</legend>
          <h2 className="text-2xl" aria-hidden>3. Payment method</h2>
          <p className="mt-1 text-sm text-stone">No payment is taken on this website. We share payment details after confirming your order.</p>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {PAYMENT_METHODS.map((m) => (
              <label
                key={m.value}
                className="flex cursor-pointer gap-3 rounded-xl border border-ink/15 p-4 hover:border-moss has-[:checked]:border-moss has-[:checked]:bg-moss/5"
              >
                <input
                  type="radio"
                  name="payment_method"
                  value={m.value}
                  checked={details.payment_method === m.value}
                  onChange={setField("payment_method")}
                  className="mt-1 accent-[var(--color-moss)]"
                />
                <span>
                  <span className="block font-medium">{m.label}</span>
                  <span className="block text-sm text-stone">{m.hint}</span>
                </span>
              </label>
            ))}
          </div>
          <FieldError id={`${formId}-payment_method-error`} message={errors.payment_method} />
        </fieldset>
      </div>

      <aside className="lg:sticky lg:top-28 lg:self-start">
        <div className="rounded-2xl border border-moss/15 bg-gradient-to-br from-moss/[0.07] to-white p-5 shadow-sm sm:p-6">
          <h2 className="text-xl">Order summary</h2>
          {chosen.length === 0 ? (
            <p className="mt-3 text-sm text-stone">No pieces chosen yet.</p>
          ) : (
            <ul className="mt-4 divide-y divide-ink/10 text-sm">
              {chosen.map(({ row, product }) => (
                <li key={row.key} className="flex justify-between gap-3 py-2">
                  <span>
                    {product!.name} <span className="text-stone">× {row.quantity}</span>
                  </span>
                  <span className="shrink-0 font-medium">
                    {product!.price === null ? "On request" : money(product!.price * row.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {chosen.length > 0 && (
            <div className="mt-3 flex justify-between border-t border-ink/15 pt-3 text-base font-semibold">
              <span>{hasUnpriced ? "Estimated total" : "Total"}</span>
              <span>{priced.length > 0 ? money(total) : "On request"}</span>
            </div>
          )}
          {hasUnpriced && <p className="mt-2 text-xs text-stone">Pieces marked “on request” are priced when we confirm your order.</p>}
          <button type="submit" disabled={pending} className={buttonClasses({ variant: "secondary", size: "lg", className: "mt-6 w-full" })}>
            {pending && <LoaderCircle className="size-4 animate-spin" aria-hidden />}
            {pending ? "Sending order…" : "Place order"}
          </button>
          <p className="mt-3 text-center text-xs text-stone">
            We confirm availability, delivery and the final price with you on WhatsApp before you pay.
          </p>
        </div>
      </aside>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  errorId,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  errorId: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      {children}
      {hint && <p className="field-hint">{hint}</p>}
      <FieldError id={errorId} message={error} />
    </div>
  );
}
