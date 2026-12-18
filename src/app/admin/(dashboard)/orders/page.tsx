import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { requireManager } from "@/lib/admin/auth";
import { adminListOrders } from "@/lib/admin/orders";
import { formatDate, formatPrice } from "@/lib/format";
import { ORDER_STATUSES, paymentLabel } from "@/lib/orders/shared";
import { getSiteSettings } from "@/lib/settings/queries";
import { buttonClasses } from "@/components/ui/button";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { FormMessage } from "@/components/admin/form-message";
import { OrderStatusBadge } from "@/components/admin/order-manage-form";
import { OrdersSetupNotice } from "@/components/admin/orders-setup-notice";

export const metadata: Metadata = { title: "Orders" };

function param(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

export default async function AdminOrdersPage({ searchParams }: PageProps<"/admin/orders">) {
  await requireManager();
  const sp = await searchParams;
  const filters = { status: param(sp.status), q: param(sp.q) };
  const [{ orders, setupNeeded }, settings] = await Promise.all([adminListOrders(filters), getSiteSettings()]);
  const isFiltered = Boolean(filters.status || filters.q);

  return (
    <>
      <AdminPageHeader
        title="Orders"
        description={`${orders.length} ${orders.length === 1 ? "order" : "orders"}${isFiltered ? " matching filters" : ""}. Customers place these from the “Place an order” page.`}
        actions={
          <a href="/order" target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "outline" })}>
            Open order page
          </a>
        }
      />

      {sp.deleted === "1" && (
        <div className="mb-6">
          <FormMessage type="success">Order deleted.</FormMessage>
        </div>
      )}

      {setupNeeded ? (
        <OrdersSetupNotice />
      ) : (
        <>
          <form method="get" className="mb-6 flex flex-wrap items-end gap-3 rounded-lg border border-ink/10 bg-white p-4 shadow-sm" role="search">
            <div className="min-w-48 flex-1">
              <label htmlFor="q" className="field-label">Search</label>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-stone" aria-hidden />
                <input id="q" name="q" defaultValue={filters.q} maxLength={100} placeholder="Order number, name, phone or city" className="field-input pl-9" />
              </div>
            </div>
            <div>
              <label htmlFor="status" className="field-label">Status</label>
              <select id="status" name="status" defaultValue={filters.status} className="field-input">
                <option value="">All</option>
                {ORDER_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>
            <button type="submit" className={buttonClasses({ variant: "outline" })}>Filter</button>
            {isFiltered && (
              <Link href="/admin/orders" className={buttonClasses({ variant: "ghost" })}>Clear</Link>
            )}
          </form>

          {orders.length === 0 ? (
            <div className="rounded-lg border border-dashed border-ink/20 bg-white px-6 py-16 text-center text-sm text-stone">
              {isFiltered
                ? "No orders match these filters."
                : "No orders yet. Share the order page link with customers after a WhatsApp enquiry."}
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-ink/10 bg-white shadow-sm">
              <table className="w-full min-w-[860px] text-left text-sm">
                <thead className="border-b border-ink/10 bg-ivory text-xs tracking-wide text-stone uppercase">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-medium">Order</th>
                    <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                    <th scope="col" className="px-4 py-3 font-medium">Pieces</th>
                    <th scope="col" className="px-4 py-3 font-medium">Total</th>
                    <th scope="col" className="px-4 py-3 font-medium">Payment</th>
                    <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {orders.map((o) => (
                    <tr key={o.id} className="hover:bg-ivory/60">
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">#{o.orderNumber}</Link>
                        <span className="block text-xs text-stone">{formatDate(o.createdAt, settings.locale)}</span>
                      </td>
                      <td className="px-4 py-3">
                        <Link href={`/admin/orders/${o.id}`} className="block hover:underline">{o.customerName}</Link>
                        <span className="block text-xs text-stone">{o.phone} · {o.city}</span>
                      </td>
                      <td className="max-w-72 px-4 py-3">
                        <span className="line-clamp-2">
                          {o.items.map((i) => `${i.productName}${i.quantity > 1 ? ` × ${i.quantity}` : ""}`).join(", ")}
                        </span>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        {formatPrice(o.total, { currency: o.currency, locale: settings.locale }) ?? "On request"}
                      </td>
                      <td className="px-4 py-3 text-stone">{paymentLabel(o.paymentMethod)}</td>
                      <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </>
  );
}
