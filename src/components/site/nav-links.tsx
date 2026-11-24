"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";
import { siteConfig } from "@/config/site";

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return (
    pathname === href ||
    pathname.startsWith(`${href}/`) ||
    (href === "/products" && pathname.startsWith("/categories"))
  );
}

type Props = { linkClassName: string; listClassName: string; onNavigate?: () => void };

function Links({ pathname, linkClassName, listClassName, onNavigate }: Props & { pathname?: string }) {
  return (
    <ul className={listClassName}>
      {siteConfig.nav.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            onClick={onNavigate}
            aria-current={pathname && isActive(pathname, item.href) ? "page" : undefined}
            className={linkClassName}
          >
            {item.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ActiveLinks(props: Props) {
  const pathname = usePathname();
  return <Links {...props} pathname={pathname} />;
}

/**
 * Main navigation. The current URL is only known at request time, so the
 * active-state version streams in behind Suspense; the fallback is identical
 * minus highlighting, keeping pages fully prerenderable.
 */
export function NavLinks(props: Props) {
  return (
    <Suspense fallback={<Links {...props} />}>
      <ActiveLinks {...props} />
    </Suspense>
  );
}
