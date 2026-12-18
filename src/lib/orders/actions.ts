"use server";

import { after } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { createPublicClient } from "@/lib/supabase/public";
import { FieldErrors, isUuid, readText } from "@/lib/validation";
import {
  isPaymentMethod,
  isValidPhone,
  MAX_ITEM_QUANTITY,
  MAX_ORDER_ITEMS,
  normalizePhone,
} from "./shared";
import { sendNewOrderEmail } from "./notify";

export type PlaceOrderState =
  | { ok: true; orderNumber: number }
  | { ok: false; error: string; fieldErrors?: Record<string, string> }
  | null;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Public Server Action behind the order form. Anyone can call it, so it only
 * validates input and hands it to the `place_order` database function, which
 * reads names and prices from the catalogue and applies a rate limit.
 */
export async function placeOrder(_prev: PlaceOrderState, formData: FormData): Promise<PlaceOrderState> {
  // Honeypot: real visitors never see or fill this field.
  if (String(formData.get("website") ?? "").trim() !== "") {
    return { ok: false, error: "Your order could not be sent. Please message us on WhatsApp instead." };
  }

  const errors = new FieldErrors();

  const productIds = formData.getAll("product_id").map(String);
  const quantities = formData.getAll("quantity").map(String);
  const items: { product_id: string; quantity: number }[] = [];
  productIds.forEach((id, i) => {
    if (!id) return;
    const quantity = Number(quantities[i] ?? "1");
    if (!isUuid(id)) errors.add("items", "Please choose a piece from the list.");
    else if (!Number.isInteger(quantity) || quantity < 1 || quantity > MAX_ITEM_QUANTITY) {
      errors.add("items", `Quantity must be between 1 and ${MAX_ITEM_QUANTITY}.`);
    } else if (items.some((item) => item.product_id === id)) {
      errors.add("items", "Each piece only needs to be listed once. Change its quantity instead.");
    } else items.push({ product_id: id, quantity });
  });
  if (items.length === 0) errors.add("items", "Please choose at least one piece.");
  if (items.length > MAX_ORDER_ITEMS) errors.add("items", `You can order up to ${MAX_ORDER_ITEMS} different pieces at once.`);

  const customerName = readText(formData, "customer_name", { label: "Your name", required: true, max: 100 }, errors);
  if (customerName && customerName.length < 2) errors.add("customer_name", "Please enter your full name.");

  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  if (!phone) errors.add("phone", "Your WhatsApp number is required.");
  else if (!isValidPhone(phone)) errors.add("phone", "Enter a valid phone number, e.g. 0300 1234567 or +44 7700 900123.");

  const email = readText(formData, "email", { label: "Email", max: 254 }, errors);
  if (email && !EMAIL_RE.test(email)) errors.add("email", "Enter a valid email address, or leave it blank.");

  const city = readText(formData, "city", { label: "City", required: true, max: 80 }, errors);
  if (city && city.length < 2) errors.add("city", "Please enter your city.");

  const address = readText(formData, "address", { label: "Delivery address", required: true, max: 500, multiline: true }, errors);
  if (address && address.length < 5) errors.add("address", "Please enter your full address.");

  const notes = readText(formData, "notes", { label: "Notes", max: 1000, multiline: true }, errors);

  const paymentMethod = formData.get("payment_method");
  if (!isPaymentMethod(paymentMethod)) errors.add("payment_method", "Please choose how you would like to pay.");

  if (errors.hasErrors) {
    return { ok: false, error: "Please check the highlighted fields.", fieldErrors: errors.errors };
  }
  if (!isSupabaseConfigured) {
    return { ok: false, error: "Online ordering is not available right now. Please message us on WhatsApp." };
  }

  const { data, error } = await createPublicClient().rpc("place_order", {
    p_customer_name: customerName,
    p_phone: phone,
    p_email: email,
    p_city: city,
    p_address: address,
    p_notes: notes,
    p_payment_method: paymentMethod as string,
    p_items: items,
  });

  if (error) {
    // Messages raised on purpose by place_order are safe to show; anything else is logged.
    if (error.code === "22023" || error.code === "P0001") return { ok: false, error: error.message };
    console.error("[place order]", error);
    return { ok: false, error: "Your order could not be sent. Please try again, or message us on WhatsApp." };
  }

  const orderNumber = Number(data);
  // Email the shop owner once the customer already has their confirmation (does nothing if email is not set up).
  after(() =>
    sendNewOrderEmail({
      orderNumber,
      customerName,
      phone,
      email,
      city,
      address,
      notes,
      paymentMethod: paymentMethod as string,
      items,
    }),
  );

  return { ok: true, orderNumber };
}
