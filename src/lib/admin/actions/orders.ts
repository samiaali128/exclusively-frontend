"use server";

import { redirect } from "next/navigation";
import { refresh } from "next/cache";
import { authorizeManager } from "@/lib/admin/auth";
import { isOrderStatus } from "@/lib/orders/shared";
import { FieldErrors, isUuid, readText } from "@/lib/validation";
import type { ActionResult } from "@/types/catalog";
import { toErrorResult } from "./shared";

export type OrderFormState = ActionResult | null;

/** Update an order's status and the manager's private notes. */
export async function updateOrder(_prev: OrderFormState, formData: FormData): Promise<OrderFormState> {
  try {
    const { supabase } = await authorizeManager();
    const id = String(formData.get("id") ?? "");
    if (!isUuid(id)) return { ok: false, error: "Invalid order." };

    const errors = new FieldErrors();
    const status = formData.get("status");
    if (!isOrderStatus(status)) errors.add("status", "Choose a status.");
    const managerNotes = readText(formData, "manager_notes", { label: "Notes", max: 2000, multiline: true }, errors);
    if (errors.hasErrors) return { ok: false, error: "Please check the highlighted fields.", fieldErrors: errors.errors };

    const { error } = await supabase
      .from("orders")
      .update({ status: status as string, manager_notes: managerNotes })
      .eq("id", id);
    if (error) throw error;

    refresh();
    return { ok: true, message: "Order updated." };
  } catch (error) {
    return toErrorResult(error, "Could not update the order.");
  }
}

/** Permanently delete an order (for spam or test orders). */
export async function deleteOrder(id: string): Promise<ActionResult> {
  try {
    if (!isUuid(id)) return { ok: false, error: "Invalid order." };
    const { supabase } = await authorizeManager();
    const { error } = await supabase.from("orders").delete().eq("id", id);
    if (error) throw error;
  } catch (error) {
    return toErrorResult(error, "Could not delete the order.");
  }
  redirect("/admin/orders?deleted=1");
}
