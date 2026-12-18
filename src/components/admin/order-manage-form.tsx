"use client";

import { useActionState, useState, useTransition } from "react";
import { LoaderCircle, Trash } from "lucide-react";
import { deleteOrder, updateOrder, type OrderFormState } from "@/lib/admin/actions/orders";
import { ORDER_STATUSES } from "@/lib/orders/shared";
import { buttonClasses } from "@/components/ui/button";
import { FieldError, FormMessage } from "./form-message";
import { SubmitButton } from "./submit-button";

export function OrderStatusBadge({ status }: { status: string }) {
  const info = ORDER_STATUSES.find((s) => s.value === status);
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${info?.className ?? "bg-sand text-charcoal"}`}>
      {info?.label ?? status}
    </span>
  );
}

export function OrderManageForm({
  order,
}: {
  order: { id: string; orderNumber: number; status: string; managerNotes: string };
}) {
  const [state, action] = useActionState<OrderFormState, FormData>(updateOrder, null);
  const [deleting, startDelete] = useTransition();
  // Controlled so the chosen values stay on screen after saving (React resets uncontrolled forms).
  const [status, setStatus] = useState(order.status);
  const [notes, setNotes] = useState(order.managerNotes);
  const errors = state && !state.ok ? (state.fieldErrors ?? {}) : {};

  const onDelete = () => {
    if (!confirm(`Delete order #${order.orderNumber}? This cannot be undone.`)) return;
    startDelete(async () => {
      const result = await deleteOrder(order.id);
      if (result && !result.ok) alert(result.error);
    });
  };

  return (
    <form action={action} className="space-y-5">
      <input type="hidden" name="id" value={order.id} />
      {state && !state.ok && <FormMessage type="error">{state.error}</FormMessage>}
      {state?.ok && state.message && <FormMessage type="success">{state.message}</FormMessage>}

      <div>
        <label htmlFor="status" className="field-label">Status</label>
        <select id="status" name="status" value={status} onChange={(e) => setStatus(e.target.value)} className="field-input">
          {ORDER_STATUSES.map((s) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
        <FieldError id="status-error" message={errors.status} />
      </div>

      <div>
        <label htmlFor="manager_notes" className="field-label">Private notes</label>
        <textarea
          id="manager_notes"
          name="manager_notes"
          rows={5}
          maxLength={2000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="field-input"
          placeholder="e.g. Agreed price, courier tracking number, payment received…"
        />
        <p className="field-hint">Only managers can see these notes.</p>
        <FieldError id="manager_notes-error" message={errors.manager_notes} />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <SubmitButton pendingLabel="Saving…">Save changes</SubmitButton>
        <button
          type="button"
          onClick={onDelete}
          disabled={deleting}
          className={buttonClasses({ variant: "ghost", className: "text-danger hover:bg-danger/10" })}
        >
          {deleting ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Trash className="size-4" aria-hidden />}
          Delete order
        </button>
      </div>
    </form>
  );
}
