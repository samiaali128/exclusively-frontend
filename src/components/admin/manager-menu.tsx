import { LogOut } from "lucide-react";
import { getManager } from "@/lib/admin/auth";
import { signOut } from "@/lib/admin/actions/auth";

export async function ManagerMenu({ compact = false }: { compact?: boolean }) {
  const manager = await getManager();
  if (!manager) return null;

  return (
    <form action={signOut} className={compact ? "flex items-center gap-3" : "px-3 py-2"}>
      <p className={`truncate text-xs ${compact ? "text-stone" : "mb-2 text-ivory/50"}`} title={manager.email}>
        {manager.email}
      </p>
      <button
        type="submit"
        className={`flex items-center gap-2 text-sm ${
          compact ? "text-ink hover:text-danger" : "text-ivory/70 hover:text-ivory"
        }`}
      >
        <LogOut className="size-4" aria-hidden /> Sign out
      </button>
    </form>
  );
}
