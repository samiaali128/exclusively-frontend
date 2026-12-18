import "server-only";
import { absoluteUrl } from "@/config/site";
import { formatPrice } from "@/lib/format";
import { createPublicClient } from "@/lib/supabase/public";
import { getSiteSettings } from "@/lib/settings/queries";
import { paymentLabel } from "./shared";

/**
 * Emails the shop owner when a customer places an order, using Resend's HTTP API
 * (https://resend.com). Configured only through environment variables:
 *
 *   RESEND_API_KEY            Resend API key (server-only, never NEXT_PUBLIC_).
 *   ORDER_NOTIFICATION_EMAIL  Where the alert goes. Comma-separate several addresses.
 *   ORDER_EMAIL_FROM          Optional sender. Without a verified domain Resend only
 *                             allows "onboarding@resend.dev", and then only to the
 *                             email address the Resend account was created with.
 *
 * If either required variable is missing, no email is sent. Failures are logged
 * and never affect the customer's order.
 */

export type OrderNotice = {
  orderNumber: number;
  customerName: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  notes: string;
  paymentMethod: string;
  items: { product_id: string; quantity: number }[];
};

const DEFAULT_FROM = "Exclusively Taxidermy <onboarding@resend.dev>";

export function isOrderEmailConfigured() {
  return Boolean(process.env.RESEND_API_KEY && process.env.ORDER_NOTIFICATION_EMAIL);
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export async function sendNewOrderEmail(order: OrderNotice): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const to = (process.env.ORDER_NOTIFICATION_EMAIL ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (!apiKey || to.length === 0) return;

  try {
    const settings = await getSiteSettings();
    const money = (value: number | null) =>
      formatPrice(value, { currency: settings.currency, locale: settings.locale }) ?? "On request";

    // Names and prices come from the catalogue (the same source place_order used), not from the form.
    const ids = order.items.map((i) => i.product_id);
    const { data: products } = await createPublicClient().from("products").select("id, name, price").in("id", ids);
    const byId = new Map((products ?? []).map((p) => [p.id, p]));
    const lines = order.items.map((item) => {
      const product = byId.get(item.product_id);
      const price = product?.price === null || product?.price === undefined ? null : Number(product.price);
      return { name: product?.name ?? "Piece", quantity: item.quantity, subtotal: price === null ? null : price * item.quantity };
    });
    const total = lines.some((l) => l.subtotal === null) ? null : lines.reduce((sum, l) => sum + (l.subtotal ?? 0), 0);

    const adminUrl = absoluteUrl(`/admin/orders?q=${order.orderNumber}`);
    const subject = `New order #${order.orderNumber} from ${order.customerName}`;

    const rows = lines
      .map(
        (l) =>
          `<tr><td style="padding:6px 0">${escapeHtml(l.name)} &times; ${l.quantity}</td><td style="padding:6px 0;text-align:right">${escapeHtml(money(l.subtotal))}</td></tr>`,
      )
      .join("");
    const detail = (label: string, value: string) =>
      value
        ? `<tr><td style="padding:4px 12px 4px 0;color:#675b5d;vertical-align:top">${label}</td><td style="padding:4px 0;white-space:pre-line">${escapeHtml(value)}</td></tr>`
        : "";

    const html = `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#171112;max-width:560px">
  <h2 style="margin:0 0 4px">New order #${order.orderNumber}</h2>
  <p style="margin:0 0 16px;color:#675b5d">Placed on ${escapeHtml(settings.siteName)}. No payment has been taken.</p>
  <table style="width:100%;border-collapse:collapse;border-top:1px solid #e9dfd7;border-bottom:1px solid #e9dfd7">${rows}
    <tr><td style="padding:8px 0;font-weight:bold">Total</td><td style="padding:8px 0;text-align:right;font-weight:bold">${escapeHtml(money(total))}</td></tr>
  </table>
  <table style="margin-top:16px;border-collapse:collapse">
    ${detail("Name", order.customerName)}
    ${detail("WhatsApp", order.phone)}
    ${detail("Email", order.email)}
    ${detail("City", order.city)}
    ${detail("Address", order.address)}
    ${detail("Payment", paymentLabel(order.paymentMethod))}
    ${detail("Notes", order.notes)}
  </table>
  <p style="margin:24px 0"><a href="${adminUrl}" style="background:#8a2433;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Open the order in the dashboard</a></p>
</div>`;

    const text = [
      `New order #${order.orderNumber} on ${settings.siteName}. No payment has been taken.`,
      "",
      ...lines.map((l) => `${l.name} x ${l.quantity}: ${money(l.subtotal)}`),
      `Total: ${money(total)}`,
      "",
      `Name: ${order.customerName}`,
      `WhatsApp: ${order.phone}`,
      order.email ? `Email: ${order.email}` : "",
      `City: ${order.city}`,
      `Address: ${order.address}`,
      `Payment: ${paymentLabel(order.paymentMethod)}`,
      order.notes ? `Notes: ${order.notes}` : "",
      "",
      `Open in the dashboard: ${adminUrl}`,
    ]
      .filter((line, i, all) => line !== "" || all[i - 1] !== "")
      .join("\n");

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.ORDER_EMAIL_FROM || DEFAULT_FROM,
        to,
        subject,
        html,
        text,
        ...(order.email && { reply_to: order.email }),
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!response.ok) {
      console.error("[order email] Resend returned", response.status, await response.text().catch(() => ""));
    }
  } catch (error) {
    console.error("[order email] could not send", error);
  }
}
