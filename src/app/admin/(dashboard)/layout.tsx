import Link from "next/link";
import { Suspense } from "react";
import { ExternalLink } from "lucide-react";
import { getSiteSettings } from "@/lib/settings/queries";
import { AdminNav } from "@/components/admin/admin-nav";
import { ManagerMenu } from "@/components/admin/manager-menu";

// Dashboard routes read the session cookie on every request.
export const instant = false;

export default async function DashboardLayout({ children }: LayoutProps<"/admin">) {
  const settings = await getSiteSettings();
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <aside className="border-b border-ink/10 bg-ink text-ivory lg:sticky lg:top-0 lg:h-screen lg:w-60 lg:shrink-0 lg:border-r lg:border-b-0">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between px-4 py-4 lg:px-5 lg:py-6">
            <Link href="/admin" className="text-xl leading-tight">
              {settings.siteName}
              <span className="block font-sans text-xs tracking-widest text-brass-light uppercase">
                Dashboard
              </span>
            </Link>
          </div>
          <AdminNav />
          <div className="mt-auto hidden space-y-1 border-t border-ivory/10 p-3 lg:block">
            <a
              href="/"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm text-ivory/70 hover:bg-ivory/10 hover:text-ivory"
            >
              <ExternalLink className="size-4" aria-hidden /> View website
            </a>
            <Suspense fallback={<div className="h-16" />}>
              <ManagerMenu />
            </Suspense>
          </div>
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex items-center justify-end gap-3 border-b border-ink/10 bg-white px-4 py-2 lg:hidden">
          <Suspense>
            <ManagerMenu compact />
          </Suspense>
        </div>
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
