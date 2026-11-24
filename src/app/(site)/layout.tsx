import { TopBar } from "@/components/site/top-bar";
import { SiteHeader } from "@/components/site/site-header";
import { SiteFooter } from "@/components/site/site-footer";
import { FloatingWhatsAppButton } from "@/components/whatsapp/whatsapp-button";
import { getSiteSettings } from "@/lib/settings/queries";
import { generalEnquiryLink } from "@/lib/whatsapp";

export default async function SiteLayout({ children }: LayoutProps<"/">) {
  const settings = await getSiteSettings();
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded focus:bg-ink focus:px-3 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <div className="scroll-progress" aria-hidden />
      <TopBar />
      <SiteHeader whatsappHref={generalEnquiryLink(settings)} siteName={settings.siteName} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <SiteFooter />
      <FloatingWhatsAppButton />
    </>
  );
}
