import type { Metadata } from "next";
import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { requireManager } from "@/lib/admin/auth";
import { adminListGalleryImages } from "@/lib/admin/queries";
import { AdminPageHeader, Panel } from "@/components/admin/admin-page-header";
import { GalleryManager } from "@/components/admin/gallery-manager";
import { FormMessage } from "@/components/admin/form-message";
import { GALLERY_MAX, GALLERY_MIN } from "@/config/gallery";

export const metadata: Metadata = { title: "Gallery" };

export default async function AdminGalleryPage() {
  await requireManager();
  const { images, setupNeeded } = await adminListGalleryImages();

  return (
    <>
      <AdminPageHeader
        title="Gallery"
        description={`Photos for the public masonry gallery. Add at least ${GALLERY_MIN} (up to ${GALLERY_MAX}) for a balanced layout.`}
        actions={
          <Link
            href="/gallery"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-md border border-ink/15 bg-white px-3 py-2 text-sm hover:bg-ink/5"
          >
            View gallery <ExternalLink className="size-3.5" aria-hidden />
          </Link>
        }
      />
      {setupNeeded ? (
        <Panel>
          <FormMessage type="error">
            The gallery table has not been created in Supabase yet. Open the Supabase SQL Editor and run the file{" "}
            <code>supabase/gallery-setup.sql</code>, then reload this page.
          </FormMessage>
        </Panel>
      ) : (
        <Panel>
          <GalleryManager images={images} />
        </Panel>
      )}
    </>
  );
}
