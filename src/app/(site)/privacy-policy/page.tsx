import type { Metadata } from "next";
import { siteConfig } from "@/config/site";
import { getSiteSettings } from "@/lib/settings/queries";
import { PageHeader } from "@/components/site/page-header";

export async function generateMetadata(): Promise<Metadata> {
  const settings = await getSiteSettings();
  return {
    title: "Privacy Policy",
    description: `How ${settings.siteName} collects, uses and protects your personal information.`,
    alternates: { canonical: "/privacy-policy" },
  };
}

// NOTE: Template wording. Have it reviewed for your jurisdiction before launch.
const LAST_UPDATED = "24 November 2026";

export default async function PrivacyPolicyPage() {
  const settings = await getSiteSettings();
  const email = settings.email;

  return (
    <>
      <PageHeader eyebrow="Legal" title="Privacy Policy" breadcrumbs={[{ label: "Privacy Policy" }]}>
        <p>Last updated: {LAST_UPDATED}</p>
      </PageHeader>

      <div className="container-page py-14">
        <div className="max-w-3xl space-y-10 leading-relaxed text-charcoal [&_h2]:mb-3 [&_h2]:text-2xl [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
          <section>
            <h2>Who we are</h2>
            <p>
              {settings.siteName} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) operates this website ({siteConfig.url}) as an
              online catalogue. We do not sell products online, and we do not process payments through this site.
            </p>
          </section>

          <section>
            <h2>Information we collect</h2>
            <ul>
              <li>
                <strong>Enquiries:</strong> when you contact us via WhatsApp, email or phone, we receive the
                information you choose to share, such as your name, phone number and message.
              </li>
              <li>
                <strong>Technical data:</strong> our hosting provider may log standard information such as IP
                address, browser type and pages visited, for security and performance.
              </li>
            </ul>
            <p className="mt-3">
              This website does not use advertising or tracking cookies. Cookies are used only to keep
              authorised staff signed in to the private management area.
            </p>
          </section>

          <section>
            <h2>WhatsApp</h2>
            <p>
              Enquiry buttons open WhatsApp with a pre-filled message. WhatsApp is operated by WhatsApp LLC /
              Meta, and your use of it is governed by WhatsApp&rsquo;s own privacy policy. We only see the
              messages you send to us.
            </p>
          </section>

          <section>
            <h2>How we use your information</h2>
            <ul>
              <li>To respond to your enquiries and provide information about our pieces.</li>
              <li>To arrange viewings, sales and delivery that you request.</li>
              <li>To comply with legal obligations, including record-keeping for protected species.</li>
            </ul>
            <p className="mt-3">We never sell your personal information.</p>
          </section>

          <section>
            <h2>How long we keep it</h2>
            <p>
              We keep enquiry correspondence only as long as needed to deal with your request, and transaction
              records for as long as the law requires.
            </p>
          </section>

          <section>
            <h2>Your rights</h2>
            <p>
              Depending on where you live, you may have the right to access, correct or delete the personal
              information we hold about you, or to object to its use. To make a request, contact us using the
              details below.
            </p>
          </section>

          <section>
            <h2>Contact</h2>
            <p>
              Questions about this policy can be sent to{" "}
              {email ? (
                <a href={`mailto:${email}`} className="underline hover:text-moss">{email}</a>
              ) : (
                "us via the contact page"
              )}
              .
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
