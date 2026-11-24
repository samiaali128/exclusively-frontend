import { LoaderCircle } from "lucide-react";

export default function DashboardLoading() {
  return (
    <div className="flex items-center gap-2 py-10 text-sm text-stone" role="status">
      <LoaderCircle className="size-4 animate-spin" aria-hidden /> Loading…
    </div>
  );
}
