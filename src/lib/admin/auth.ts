import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";

export type Manager = { id: string; email: string };

/**
 * Returns the signed-in manager, or null when the visitor is signed out or
 * their account is not in the `managers` allow-list. Deduplicated per request.
 */
export const getManager = cache(async (): Promise<Manager | null> => {
  const supabase = await createServerSupabase();
  // getUser() validates the session with the Auth server (never trust cookies alone).
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("managers")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (error || !data) return null;
  return { id: user.id, email: user.email ?? "" };
});

/** For pages: redirect to login when not an authorized manager. */
export async function requireManager(): Promise<Manager> {
  const manager = await getManager();
  if (!manager) redirect("/admin/login");
  return manager;
}

/**
 * For Server Actions: returns an authenticated Supabase client for a verified
 * manager, or throws. Every mutation goes through this.
 */
export async function authorizeManager() {
  const manager = await getManager();
  if (!manager) throw new UnauthorizedError();
  const supabase = await createServerSupabase();
  return { manager, supabase };
}

export class UnauthorizedError extends Error {
  constructor() {
    super("You are not authorized to perform this action.");
    this.name = "UnauthorizedError";
  }
}
