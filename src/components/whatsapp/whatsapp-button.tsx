import { buttonClasses } from "@/components/ui/button";
import { getSiteSettings } from "@/lib/settings/queries";
import { generalEnquiryLink, productEnquiryLink } from "@/lib/whatsapp";
import { WhatsAppIcon } from "./whatsapp-icon";

type Props = {
  product?: { name: string; slug: string };
  label?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
};

/**
 * Opens a WhatsApp chat via the standard Click-to-Chat URL. The number comes from
 * Dashboard → Settings. With `product`, the message is prefilled with its name and URL.
 */
export async function WhatsAppButton({ product, label, size = "lg", className = "" }: Props) {
  const settings = await getSiteSettings();
  const href = product ? productEnquiryLink(settings, product) : generalEnquiryLink(settings);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonClasses({ variant: "whatsapp", size, className })}
    >
      <WhatsAppIcon className="size-5" />
      {label ?? (product ? "Enquire on WhatsApp" : "Chat on WhatsApp")}
    </a>
  );
}

export async function FloatingWhatsAppButton() {
  const href = generalEnquiryLink(await getSiteSettings());
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="fixed right-4 bottom-4 z-40 inline-flex size-14 items-center justify-center rounded-full bg-whatsapp text-white shadow-lg shadow-black/25 ring-4 ring-white/70 transition-transform hover:scale-105 hover:bg-whatsapp-dark sm:right-6 sm:bottom-6"
    >
      <WhatsAppIcon className="size-7" />
    </a>
  );
}
