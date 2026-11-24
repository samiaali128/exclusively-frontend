"use client";

import Link from "next/link";
import { useState } from "react";
import { Feather, Menu, X } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { NavLinks } from "./nav-links";

export function SiteHeader({ whatsappHref, siteName }: { whatsappHref: string | null; siteName: string }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-white/90 shadow-sm backdrop-blur-md">
      <div className="container-page flex h-16 items-center justify-between gap-6 sm:h-[72px]">
        <Link href="/" className="flex items-center gap-3" onClick={() => setOpen(false)}>
          <span className="inline-flex size-10 items-center justify-center rounded-xl bg-gradient-to-br from-moss to-[#b0394a] text-white shadow-md shadow-moss/30">
            <Feather className="size-5" aria-hidden />
          </span>
          <span className="leading-tight">
            <span className="block text-base font-semibold tracking-tight sm:text-lg">{siteName}</span>
            <span className="hidden text-[0.6875rem] tracking-wide text-stone uppercase sm:block">
              Fine taxidermy &amp; curiosities
            </span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden md:block">
          <NavLinks
            listClassName="flex items-center gap-1 text-sm font-medium"
            linkClassName="rounded-md px-3 py-2 text-charcoal transition-colors hover:bg-parchment hover:text-moss aria-[current=page]:bg-moss/10 aria-[current=page]:text-moss"
          />
        </nav>

        <div className="flex items-center gap-2">
          {whatsappHref && (
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonClasses({ variant: "whatsapp", size: "md", className: "max-sm:hidden whitespace-nowrap" })}
            >
              Enquire now
            </a>
          )}
          <button
            type="button"
            className="inline-flex size-10 items-center justify-center rounded-md hover:bg-parchment md:hidden"
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Close menu" : "Open menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-6" /> : <Menu className="size-6" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Mobile" className="border-t border-ink/10 bg-white md:hidden">
          <NavLinks
            listClassName="container-page flex flex-col py-2"
            linkClassName="block rounded-md px-2 py-3 text-base font-medium aria-[current=page]:text-moss"
            onNavigate={() => setOpen(false)}
          />
        </nav>
      )}
    </header>
  );
}
