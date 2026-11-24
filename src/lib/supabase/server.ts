import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { Database } from "@/types/database";
import { assertSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "./env";

/**
 * Request-scoped client carrying the signed-in manager's session (from cookies).
 * Use in Server Components (behind Suspense), Server Actions and Route Handlers.
 */
export async function createServerSupabase() {
  // Read cookies first: this marks the caller as request-time before any other work.
  const cookieStore = await cookies();
  assertSupabaseConfigured();

  return createServerClient<Database>(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component: cookies are read-only there.
          // The proxy refreshes sessions, so this is safe to ignore.
        }
      },
    },
  });
}
