import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink, Mail, Phone } from "lucide-react";
import { requireManager } from "@/lib/admin/auth";
import { adminGetOrder } from "@/lib/admin/orders";
import { formatPrice, toParagraphs } from "@/lib/format";
import { paymentLabel, whatsappDigits } from "@/lib/orders/shared";
import { getSiteSettings } from "@/lib/settings/queries";
import { buttonClasses } from "@/components/ui/button";
import { AdminPageHeader, Panel } from "@/components/admin/admin-page-header";
import { OrderManageForm, OrderStatusBadge } from "@/components/admin/order-manage-form";
import { WhatsAppIcon } from "@/components/whatsapp/whatsapp-icon";

export const metadata: Metadata = { title: "Order" };

export default async function AdminOrderPage({ params }: PageProps<"/admin/orders/[id]">) {
  await requireManager();
  const { id } = await params;
  const [order, settings] = await Promise.all([adminGetOrder(id), getSiteSettings()]);
  if (!order) notFound();

  const money = (value: number | null) =>
    formatPrice(value, { currency: order.currency, locale: settings.locale }) ?? "On request";
  const placed = new Intl.DateTimeFormat(settings.locale, { dateStyle: "medium", timeStyle: "short" }).format(
    new Date(order.createdAt),
  );
  const digits = whatsappDigits(order.phone);
  const firstName = order.customerName.split(" ")[0];
  const whatsappHref = digits
    ? `https://wa.me/${digits}?text=${encodeURIComponent(
        `Hello ${firstName}, thank you for your order #${order.orderNumber} with ${settings.siteName}.`,
      )}`
    : null;

  return (
    <>
      <Link href="/admin/orders" className="mb-4 inline-flex items-center gap-1 text-sm text-stone hover:text-ink">
        <ArrowLeft className="size-4" aria-hidden /> Orders
      </Link>
      <AdminPageHeader
        title={`Order #${order.orderNumber}`}
        description={`Placed ${placed}`}
        actions={<OrderStatusBadge status={order.status} />}
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <Panel title="Pieces">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[480px] text-left text-sm">
                <thead className="border-b border-ink/10 text-xs tracking-wide text-stone uppercase">
                  <tr>
                    <th scope="col" className="py-2 pr-4 font-medium">Piece</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Price</th>
                    <th scope="col" className="py-2 pr-4 font-medium">Qty</th>
                    <th scope="col" className="py-2 text-right font-medium">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink/10">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 pr-4">
                        {item.productId ? (
                          <Link href={`/admin/products/${item.productId}`} className="font-medium hover:underline">
                            {item.productName}
                          </Link>
                        ) : (
                          <span className="font-medium">{item.productName}</span>
                        )}
                        <a
                          href={`/products/${item.productSlug}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="ml-2 inline-flex items-center gap-1 text-xs text-stone hover:text-ink"
                        >
                          View <ExternalLink className="size-3" aria-hidden />
                        </a>
                      </td>
                      <td className="py-3 pr-4 whitespace-nowrap">{money(item.unitPrice)}</td>
                      <td className="py-3 pr-4">{item.quantity}</td>
                      <td className="py-3 text-right whitespace-nowrap">
                        {item.unitPrice === null ? "On request" : money(item.unitPrice * item.quantity)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="border-t border-ink/15 font-semibold">
                    <td colSpan={3} className="pt-3">Total</td>
                    <td className="pt-3 text-right whitespace-nowrap">{money(order.total)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
            {order.total === null && (
              <p className="mt-3 text-xs text-stone">At least one piece is “price on request”. Agree the final price with the customer.</p>
            )}
            <p className="mt-2 text-xs text-stone">Prices are as listed on the website when the order was placed.</p>
          </Panel>

          <Panel title="Customer">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <Detail label="Name" value={order.customerName} />
              <Detail label="WhatsApp / phone" value={order.phone} />
              <Detail label="Email" value={order.email || "—"} />
              <Detail label="City" value={order.city} />
              <div className="sm:col-span-2">
                <Detail label="Delivery address" value={order.address} multiline />
              </div>
              <Detail label="Payment method" value={paymentLabel(order.paymentMethod)} />
              {order.notes && (
                <div className="sm:col-span-2">
                  <Detail label="Customer notes" value={order.notes} multiline />
                </div>
              )}
            </dl>
            <div className="mt-6 flex flex-wrap gap-2">
              {whatsappHref && (
                <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={buttonClasses({ variant: "whatsapp" })}>
                  <WhatsAppIcon className="size-4" /> Message on WhatsApp
                </a>
              )}
              <a href={`tel:${order.phone}`} className={buttonClasses({ variant: "outline" })}>
                <Phone className="size-4" aria-hidden /> Call
              </a>
              {order.email && (
                <a href={`mailto:${order.email}`} className={buttonClasses({ variant: "outline" })}>
                  <Mail className="size-4" aria-hidden /> Email
                </a>
              )}
            </div>
          </Panel>
        </div>

        <Panel title="Manage order" className="xl:sticky xl:top-6 xl:self-start">
          <OrderManageForm
            order={{ id: order.id, orderNumber: order.orderNumber, status: order.status, managerNotes: order.managerNotes }}
          />
        </Panel>
      </div>
    </>
  );
}

function Detail({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  return (
    <div>
      <dt className="text-xs tracking-wide text-stone uppercase">{label}</dt>
      <dd className="mt-1 font-medium">
        {multiline
          ? toParagraphs(value).map((p, i) => (
              <p key={i} className="whitespace-pre-line">{p}</p>
            ))
          : value}
      </dd>
    </div>
  );
}
