import type { ReactNode } from "react";
import { CircleCheck, CircleExclamationPoint } from "lucide-react";

export function FormMessage({ type, children }: { type: "error" | "success"; children: ReactNode }) {
  const isError = type === "error";
  return (
    <p
      role={isError ? "alert" : "status"}
      className={`flex items-start gap-2 rounded-md px-3 py-2 text-sm ${
        isError ? "bg-danger/10 text-danger" : "bg-success/10 text-success ring-1 ring-success/20"
      }`}
    >
      {isError ? (
        <CircleExclamationPoint className="mt-0.5 size-4 shrink-0" aria-hidden />
      ) : (
        <CircleCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
      )}
      <span>{children}</span>
    </p>
  );
}

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="field-error">
      {message}
    </p>
  );
}
