import type { Metadata } from "next";
import { requireManager } from "@/lib/admin/auth";
import { adminGetSettings } from "@/lib/admin/queries";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { FormMessage } from "@/components/admin/form-message";
import { SettingsForm } from "@/components/admin/settings-form";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  await requireManager();
  const settings = await adminGetSettings();

  return (
    <>
      <AdminPageHeader
        title="Settings"
        description="Business details, contact information, currency and opening hours. Changes appear on the website immediately."
      />
      {!settings.whatsappNumber && (
        <div className="mb-6">
          <FormMessage type="error">
            No WhatsApp number is set yet, so the WhatsApp enquiry buttons are hidden on the website.
          </FormMessage>
        </div>
      )}
      <SettingsForm settings={settings} />
    </>
  );
}
