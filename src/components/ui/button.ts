type Variant = "primary" | "secondary" | "light" | "outline" | "outlineLight" | "ghost" | "whatsapp" | "danger";
type Size = "sm" | "md" | "lg";

const base =
  "inline-flex items-center justify-center gap-2 rounded-lg font-medium shadow-sm transition-all active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";

const variants: Record<Variant, string> = {
  primary: "bg-ink text-ivory hover:bg-charcoal hover:shadow-md",
  secondary: "bg-moss text-ivory hover:bg-moss-dark hover:shadow-md",
  light: "bg-white text-ink hover:bg-sand hover:shadow-md",
  outlineLight: "shadow-none border border-ivory/30 bg-transparent text-ivory hover:bg-ivory/10",
  outline: "shadow-none border border-ink/20 bg-transparent text-ink hover:bg-ink/5",
  ghost: "shadow-none bg-transparent text-ink hover:bg-ink/5",
  whatsapp: "bg-whatsapp text-white shadow-whatsapp/30 hover:bg-whatsapp-dark hover:shadow-md",
  danger: "bg-danger text-white hover:bg-danger/90",
};

const sizes: Record<Size, string> = {
  sm: "h-8 px-3 text-sm",
  md: "h-10 px-4 text-sm",
  lg: "h-12 px-6 text-base",
};

export function buttonClasses({
  variant = "primary",
  size = "md",
  className = "",
}: { variant?: Variant; size?: Size; className?: string } = {}) {
  return `${base} ${variants[variant]} ${sizes[size]} ${className}`.trim();
}
