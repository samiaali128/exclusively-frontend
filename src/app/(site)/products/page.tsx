import type { Metadata } from "next";
import { PageHeader } from "@/components/site/page-header";
import { CatalogueView } from "@/components/products/catalogue-view";
import { CtaBanner } from "@/components/site/sections";

export const metadata: Metadata = {
  title: "The Collection",
  description:
    "Browse our full collection of ethically sourced taxidermy, skulls, antlers and natural-history curiosities.",
  alternates: { canonical: "/products" },
};

export default function ProductsPage() {
  return (
    <>
      <PageHeader eyebrow="The collection" title="All pieces" breadcrumbs={[{ label: "Collection" }]}>
        <p>Every specimen is ethically sourced and prepared to museum standards. Enquire about any piece on WhatsApp.</p>
      </PageHeader>
      <CatalogueView />
      <CtaBanner />
    </>
  );
}
