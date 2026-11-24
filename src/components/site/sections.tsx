import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import type { Faq, Feature } from "@/config/content";
import { buttonClasses } from "@/components/ui/button";
import { WhatsAppButton } from "@/components/whatsapp/whatsapp-button";

export function SectionHeading({
  eyebrow,
  index,
  title,
  description,
  align = "left",
  action,
}: {
  eyebrow?: string;
  /** Optional editorial section number, e.g. "01". */
  index?: string;
  title: string;
  description?: string;
  align?: "left" | "center";
  action?: ReactNode;
}) {
  return (
    <div className={`mb-10 flex flex-wrap items-end justify-between gap-4 ${align === "center" ? "justify-center text-center" : ""}`}>
      <div className={`reveal ${align === "center" ? "mx-auto max-w-2xl" : "max-w-2xl"}`}>
        {(eyebrow || index) && (
          <div className={`flex items-center gap-3 ${align === "center" ? "justify-center" : ""}`}>
            {index && <span className="text-sm font-bold text-moss tabular-nums">{index}</span>}
            <span className="h-px w-8 bg-gradient-to-r from-moss to-brass-light" aria-hidden />
            {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          </div>
        )}
        <h2 className="mt-3 text-3xl sm:text-4xl">{title}</h2>
        {description && <p className="mt-3 text-base leading-relaxed text-stone">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function FeatureGrid({ items, columns = 3 }: { items: Feature[]; columns?: 2 | 3 }) {
  return (
    <ul className={`grid gap-6 sm:grid-cols-2 ${columns === 3 ? "lg:grid-cols-3" : ""}`}>
      {items.map(({ icon: Icon, title, body }) => (
        <li key={title} className="reveal card-lift group rounded-xl border border-ink/10 bg-white p-6 shadow-sm">
          <span className="inline-flex size-12 items-center justify-center rounded-xl bg-gradient-to-br from-moss to-[#b0394a] text-white shadow-md shadow-moss/25 transition-transform group-hover:scale-110">
            <Icon className="size-5" aria-hidden />
          </span>
          <h3 className="mt-4 text-lg">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-stone">{body}</p>
        </li>
      ))}
    </ul>
  );
}

export function StepList({ items }: { items: Feature[] }) {
  return (
    <ol className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
      <span
        aria-hidden
        className="absolute top-[2.9rem] right-[12%] left-[12%] hidden border-t-2 border-dashed border-moss/25 lg:block"
      />
      {items.map(({ icon: Icon, title, body }, i) => (
        <li key={title} className="reveal card-lift relative overflow-hidden rounded-2xl border border-ink/10 bg-white p-6 shadow-sm">
          <span className="text-outline-dark pointer-events-none absolute -right-2 -bottom-6 text-8xl leading-none font-bold select-none" aria-hidden>
            {String(i + 1).padStart(2, "0")}
          </span>
          <span className="flex items-center justify-between">
            <span className="inline-flex size-11 items-center justify-center rounded-full bg-gradient-to-br from-moss to-[#b0394a] text-base font-semibold text-white shadow-md shadow-moss/30 ring-4 ring-white">
              {i + 1}
            </span>
            <Icon className="size-6 text-moss/40" aria-hidden />
          </span>
          <h3 className="mt-4 text-lg">{title}</h3>
          <p className="mt-2 text-sm leading-relaxed text-stone">{body}</p>
        </li>
      ))}
    </ol>
  );
}

/** Accessible accordion built on native <details>; works without JavaScript. */
export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="reveal divide-y divide-ink/10 overflow-hidden rounded-xl border border-ink/10 bg-white shadow-sm">
      {items.map((item) => (
        <details key={item.question} className="group px-5 py-4 transition-colors open:bg-moss/[0.04] sm:px-6">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium group-open:text-moss [&::-webkit-details-marker]:hidden">
            {item.question}
            <ChevronDown className="size-5 shrink-0 text-stone transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <p className="mt-3 text-sm leading-relaxed text-stone">{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

export function FaqJsonLd({ items }: { items: Faq[] }) {
  const data = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.question,
      acceptedAnswer: { "@type": "Answer", text: i.answer },
    })),
  };
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function CtaBanner({
  title = "Can't find what you're looking for?",
  body = "We source commissions and private requests. Message us and we will help you find the right piece.",
}: {
  title?: string;
  body?: string;
}) {
  return (
    <section className="hero-surface relative overflow-hidden text-white">
      <div className="topo-light absolute inset-0" aria-hidden />
      <div className="absolute -top-24 -right-16 size-72 rounded-full border border-white/10" aria-hidden />
      <div className="absolute -right-4 -bottom-32 size-80 rounded-full border border-white/10" aria-hidden />
      <div className="container-page relative flex flex-col items-start justify-between gap-6 py-16 lg:flex-row lg:items-center">
        <div className="max-w-2xl">
          <h2 className="text-3xl sm:text-4xl">{title}</h2>
          <p className="mt-3 text-lg text-white/70">{body}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <WhatsAppButton />
          <Link href="/contact" className={buttonClasses({ variant: "outlineLight", size: "lg" })}>
            Contact us <ArrowRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}
