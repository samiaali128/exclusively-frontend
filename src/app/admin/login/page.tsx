import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "@/components/admin/login-form";
import { getSiteSettings } from "@/lib/settings/queries";

export const metadata: Metadata = { title: "Manager sign in" };

export default async function LoginPage() {
  const settings = await getSiteSettings();
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <Link href="/" className="block text-center text-3xl">
          {settings.siteName}
        </Link>
        <div className="mt-8 rounded-lg border border-ink/10 bg-white p-6 shadow-sm sm:p-8">
          <h1 className="font-sans text-xl font-semibold">Manager sign in</h1>
          <p className="mt-1 text-sm text-stone">Access is limited to authorised managers.</p>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
