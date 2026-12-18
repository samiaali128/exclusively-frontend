"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ClipboardList, Images, LayoutDashboard, Package, Plus, Settings, Tags } from "lucide-react";

const items = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard, exact: true },
  { href: "/admin/orders", label: "Orders", icon: ClipboardList },
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/products/new", label: "Add product", icon: Plus, exact: true },
  { href: "/admin/categories", label: "Categories", icon: Tags },
  { href: "/admin/gallery", label: "Gallery", icon: Images },
  { href: "/admin/settings", label: "Settings", icon: Settings },
];

export function AdminNav() {
  const pathname = usePathname();
  const isActive = (href: string, exact?: boolean) =>
    exact
      ? pathname === href
      : (pathname === href || pathname.startsWith(`${href}/`)) && pathname !== "/admin/products/new";

  return (
    <nav aria-label="Dashboard" className="overflow-x-auto px-2 pb-2 lg:px-3 lg:pb-0">
      <ul className="flex gap-1 lg:flex-col">
        {items.map(({ href, label, icon: Icon, exact }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={isActive(href, exact) ? "page" : undefined}
              className="flex items-center gap-2 rounded-md px-3 py-2 text-sm whitespace-nowrap text-ivory/70 hover:bg-ivory/10 hover:text-ivory aria-[current=page]:bg-ivory/15 aria-[current=page]:text-ivory"
            >
              <Icon className="size-4" aria-hidden />
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
