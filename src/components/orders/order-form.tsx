"use client";

import Image from "next/image";
import Link from "next/link";
import { useActionState, useId, useState } from "react";
import { CircleCheck, Feather, LoaderCircle, Minus, Plus, Search } from "lucide-react";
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

/** `picking` is true while the visitor is choosing (or changing) the piece for this row. */
type Row = { key: number; productId: string; quantity: number; picking: boolean };

type Props = {
  products: OrderableProduct[];
  initialProductId: string | null;
  currency: string;
  locale: string;
  whatsappNumber: string;
  siteName: string;
  /** Shown after ordering when the customer chose bank transfer. */
  bankDetails: string;
};

const emptyDetails = { customer_name: "", phone: "", email: "", city: "", address: "", notes: "", payment_method: "" };

export function OrderForm({ products, initialProductId, currency, locale, whatsappNumber, siteName, bankDetails }: Props) {
  const [state, action, pending] = useActionState<PlaceOrderState, FormData>(placeOrder, null);
  const [rows, setRows] = useState<Row[]>([
    { key: 0, productId: initialProductId ?? "", quantity: 1, picking: !initialProductId },
  ]);
  const [nextKey, setNextKey] = useState(1);
  const [details, setDetails] = useState(emptyDetails);
  const formId = useId();

  const byId = new Map(products.map((p) => [p.id, p]));
  const money = (value: number) => formatPrice(value, { currency, locale }) ?? String(value);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};
  const err = (field: string) =>
    errors[field] ? { "aria-invalid": true as const, "aria-describedby": `${formId}-${field}-error` } : {};

  const chosen = rows
    .map((r) => ({ row: r, product: byId.get(r.productId) ?? null }))
    .filter((c) => c.product && !c.row.picking);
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
        {details.payment_method === "bank_transfer" && bankDetails && (
          <div className="mt-6 rounded-xl border border-ink/10 bg-parchment p-4 text-left">
            <p className="font-semibold">Bank transfer details</p>
            <p className="mt-2 font-mono text-sm leading-relaxed whitespace-pre-line select-all">{bankDetails}</p>
            <p className="mt-3 text-xs text-stone">
              Please transfer only after we have confirmed your order and the final amount on WhatsApp. Use order number
              #{state.orderNumber} as the payment reference.
            </p>
          </div>
        )}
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
          <p className="mt-1 text-sm text-stone">Check the piece you discussed with us, set the quantity, and add more pieces if you like.</p>

          <ul className="mt-5 space-y-4">
            {rows.map((row, index) => {
              const product = byId.get(row.productId);
              const taken = new Set(rows.filter((r) => r.key !== row.key).map((r) => r.productId));
              const remove = () => setRows((current) => current.filter((r) => r.key !== row.key));
              return (
                <li key={row.key}>
                  <input type="hidden" name="product_id" value={row.picking ? "" : row.productId} />
                  <input type="hidden" name="quantity" value={row.quantity} />
                  {product && !row.picking ? (
                    <div className="flex flex-wrap items-center gap-4 rounded-xl border border-moss/20 bg-moss/[0.04] p-3 sm:flex-nowrap sm:p-4">
                      <span className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-sand">
                        {product.imageUrl ? (
                          <Image src={product.imageUrl} alt="" fill sizes="80px" className="object-cover" />
                        ) : (
                          <Feather className="m-7 size-6 text-stone" aria-hidden />
                        )}
                      </span>
                      <div className="min-w-0 flex-1 basis-40">
                        <p className="text-xs tracking-wide text-stone uppercase">{product.categoryName}</p>
                        <p className="text-lg leading-snug font-semibold">{product.name}</p>
                        <p className="text-moss">{product.price === null ? "Price on request" : money(product.price)}</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <QuantityStepper
                          value={row.quantity}
                          label={product.name}
                          onChange={(quantity) => updateRow(row.key, { quantity })}
                        />
                        <div className="flex flex-col items-start gap-1">
                          <button
                            type="button"
                            onClick={() => updateRow(row.key, { picking: true })}
                            className="text-sm font-medium text-moss hover:underline"
                          >
                            Change
                          </button>
                          {rows.length > 1 && (
                            <button type="button" onClick={remove} className="text-sm text-danger hover:underline">
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    <ProductPicker
                      products={products.filter((p) => !taken.has(p.id))}
                      money={money}
                      title={rows.length > 1 ? `Choose piece ${index + 1}` : "Choose a piece"}
                      autoFocus={row.key !== 0 || Boolean(product)}
                      onPick={(id) => updateRow(row.key, { productId: id, picking: false })}
                      onCancel={product ? () => updateRow(row.key, { picking: false }) : rows.length > 1 ? remove : undefined}
                    />
                  )}
                </li>
              );
            })}
          </ul>
          <FieldError id={`${formId}-items-error`} message={errors.items} />

          {rows.length < MAX_ORDER_ITEMS && rows.every((r) => r.productId && !r.picking) && (
            <button
              type="button"
              onClick={() => {
                setRows((current) => [...current, { key: nextKey, productId: "", quantity: 1, picking: true }]);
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

function QuantityStepper({ value, label, onChange }: { value: number; label: string; onChange: (value: number) => void }) {
  const btn =
    "inline-flex size-9 items-center justify-center text-charcoal hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-40";
  return (
    <div className="inline-flex items-center overflow-hidden rounded-lg border border-ink/15 bg-white" role="group" aria-label={`Quantity of ${label}`}>
      <button type="button" className={btn} onClick={() => onChange(value - 1)} disabled={value <= 1} aria-label="One less">
        <Minus className="size-4" />
      </button>
      <span className="w-8 text-center font-medium" aria-live="polite">{value}</span>
      <button type="button" className={btn} onClick={() => onChange(value + 1)} disabled={value >= MAX_ITEM_QUANTITY} aria-label="One more">
        <Plus className="size-4" />
      </button>
    </div>
  );
}

/** Searchable list of pieces with photos, used instead of a plain dropdown. */
function ProductPicker({
  products,
  money,
  title,
  autoFocus,
  onPick,
  onCancel,
}: {
  products: OrderableProduct[];
  money: (value: number) => string;
  title: string;
  autoFocus: boolean;
  onPick: (id: string) => void;
  onCancel?: () => void;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const categories = [...new Set(products.map((p) => p.categoryName))];
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = products.filter(
    (p) =>
      (!category || p.categoryName === category) &&
      words.every((w) => `${p.name} ${p.categoryName}`.toLowerCase().includes(w)),
  );

  return (
    <div className="rounded-xl border border-ink/15 bg-parchment/60 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{title}</p>
        {onCancel && (
          <button type="button" onClick={onCancel} className="text-sm text-stone hover:text-ink hover:underline">
            Cancel
          </button>
        )}
      </div>
      <div className="relative mt-3">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" aria-hidden />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name, e.g. peacock"
          aria-label="Search pieces"
          autoFocus={autoFocus}
          className="field-input pl-9"
        />
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filter by category">
        {["", ...categories].map((c) => (
          <button
            key={c || "all"}
            type="button"
            onClick={() => setCategory(c)}
            aria-pressed={category === c}
            className="rounded-full border border-ink/15 bg-white px-3 py-1 text-xs font-medium text-charcoal hover:border-moss aria-pressed:border-moss aria-pressed:bg-moss aria-pressed:text-white"
          >
            {c || "All"}
          </button>
        ))}
      </div>
      <ul className="mt-3 grid max-h-[26rem] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
        {shown.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => onPick(p.id)}
              className="flex w-full items-center gap-3 rounded-lg border border-ink/10 bg-white p-2 text-left hover:border-moss hover:shadow-sm"
            >
              <span className="relative size-14 shrink-0 overflow-hidden rounded-md bg-sand">
                {p.imageUrl ? (
                  <Image src={p.imageUrl} alt="" fill sizes="56px" className="object-cover" />
                ) : (
                  <Feather className="m-4 size-5 text-stone" aria-hidden />
                )}
              </span>
              <span className="min-w-0">
                <span className="block text-sm leading-snug font-medium">{p.name}</span>
                <span className="block text-xs text-stone">
                  {p.categoryName} · {p.price === null ? "Price on request" : money(p.price)}
                </span>
              </span>
            </button>
          </li>
        ))}
        {shown.length === 0 && <li className="py-6 text-center text-sm text-stone sm:col-span-2">No pieces match your search.</li>}
      </ul>
    </div>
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
