import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";
import { assertSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "./env";

/**
 * Anonymous, cookie-less client for public catalogue reads.
 * Because it never touches request data it can run inside `'use cache'`,
 * and RLS guarantees it only ever sees published products.
 */
export function createPublicClient() {
  assertSupabaseConfigured();
  return createClient<Database>(supabaseUrl, supabasePublishableKey, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
