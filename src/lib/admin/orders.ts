import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import type { Order } from "@/lib/orders/shared";
import { isOrderStatus } from "@/lib/orders/shared";
import { requireManager } from "./auth";

/** Dashboard reads for orders: uncached and run with the manager's session. */

const ORDER_SELECT = "*, order_items(*)";

type OrderRow = {
  id: string;
  order_number: number;
  status: string;
  customer_name: string;
  phone: string;
  email: string;
  city: string;
  address: string;
  notes: string;
  payment_method: string;
  currency: string;
  total: number | string | null;
  manager_notes: string;
  created_at: string;
  updated_at: string;
  order_items: {
    id: string;
    product_id: string | null;
    product_name: string;
    product_slug: string;
    unit_price: number | string | null;
    quantity: number;
    sort_order: number;
  }[];
};

const toNumber = (value: number | string | null) => (value === null ? null : Number(value));

function mapOrder(row: OrderRow): Order {
  return {
    id: row.id,
    orderNumber: row.order_number,
    status: row.status,
    customerName: row.customer_name,
    phone: row.phone,
    email: row.email,
    city: row.city,
    address: row.address,
    notes: row.notes,
    paymentMethod: row.payment_method,
    currency: row.currency,
    total: toNumber(row.total),
    managerNotes: row.manager_notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: [...(row.order_items ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => ({
        id: item.id,
        productId: item.product_id,
        productName: item.product_name,
        productSlug: item.product_slug,
        unitPrice: toNumber(item.unit_price),
        quantity: item.quantity,
      })),
  };
}

/** True when the orders table has not been created yet (migration not run). */
function isMissingTable(error: { code?: string } | null) {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

export async function adminListOrders(
  filters: { status?: string; q?: string } = {},
): Promise<{ orders: Order[]; setupNeeded: boolean }> {
  await requireManager();
  const supabase = await createServerSupabase();
  let query = supabase.from("orders").select(ORDER_SELECT).order("created_at", { ascending: false }).limit(500);

  if (filters.status && isOrderStatus(filters.status)) query = query.eq("status", filters.status);
  const q = filters.q?.trim().slice(0, 100);
  if (q) {
    const number = q.replace(/^#/, "");
    if (/^\d{1,9}$/.test(number) && Number(number) >= 1001) query = query.eq("order_number", Number(number));
    else {
      // Escape PostgREST/LIKE special characters.
      const safe = q.replace(/[\\%_,()*."']/g, " ").trim();
      if (safe) query = query.or(`customer_name.ilike.%${safe}%,phone.ilike.%${safe.replace(/\s/g, "")}%,city.ilike.%${safe}%`);
    }
  }

  const { data, error } = await query.overrideTypes<OrderRow[], { merge: false }>();
  if (error) {
    if (isMissingTable(error)) return { orders: [], setupNeeded: true };
    throw new Error(`Failed to load orders: ${error.message}`);
  }
  return { orders: data.map(mapOrder), setupNeeded: false };
}

export async function adminGetOrder(id: string): Promise<Order | null> {
  await requireManager();
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const supabase = await createServerSupabase();
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<OrderRow, { merge: false }>();
  if (error) {
    if (isMissingTable(error)) return null;
    throw new Error(`Failed to load order: ${error.message}`);
  }
  return data ? mapOrder(data) : null;
}

/** Number of orders waiting for a first reply. Zero when orders are not set up yet. */
export async function adminCountNewOrders(): Promise<number> {
  await requireManager();
  const supabase = await createServerSupabase();
  const { count, error } = await supabase
    .from("orders")
    .select("id", { count: "exact", head: true })
    .eq("status", "new");
  if (error) return 0;
  return count ?? 0;
}
