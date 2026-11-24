import type { ReactNode } from "react";

/** Infinite ticker. Content is duplicated for a seamless loop; the copy is hidden from assistive tech. */
export function Marquee({ items }: { items: ReactNode[] }) {
  const track = (hidden: boolean) => (
    <ul className="marquee-track" aria-hidden={hidden || undefined}>
      {items.map((item, i) => (
        <li key={i} className="flex items-center gap-3 whitespace-nowrap">
          {item}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee">
      {track(false)}
      {track(true)}
    </div>
  );
}

/** Circular rotating text seal. Decorative only. */
export function RotatingSeal({ text = "ETHICALLY SOURCED • MUSEUM QUALITY • ", className = "" }: { text?: string; className?: string }) {
  return (
    <div className={`size-28 ${className}`} aria-hidden>
      <svg viewBox="0 0 120 120" className="animate-spin-slow absolute inset-0 size-full">
        <defs>
          <path id="seal-circle" d="M60,60 m-46,0 a46,46 0 1,1 92,0 a46,46 0 1,1 -92,0" />
        </defs>
        <text fontSize="10.5" fontWeight="600" letterSpacing="2.2" fill="currentColor">
          <textPath href="#seal-circle">{text.repeat(2)}</textPath>
        </text>
      </svg>
      <div className="absolute inset-[26%] flex items-center justify-center rounded-full bg-gradient-to-br from-brass to-[#c48a2c] text-white shadow-lg">
        <svg viewBox="0 0 24 24" className="size-7" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z" />
          <path d="M16 8 2 22" />
          <path d="M17.5 15H9" />
        </svg>
      </div>
    </div>
  );
}

/** Curved divider placed at the bottom of a coloured section. `fill` should match the next section. */
export function WaveDivider({ fill = "#ffffff", flip = false }: { fill?: string; flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      className={`pointer-events-none absolute inset-x-0 bottom-0 h-12 w-full sm:h-20 ${flip ? "rotate-180" : ""}`}
      aria-hidden
    >
      <path d="M0,48 C240,92 480,8 720,40 C960,72 1200,92 1440,36 L1440,80 L0,80 Z" fill={fill} />
    </svg>
  );
}
