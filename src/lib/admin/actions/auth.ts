"use server";

import { redirect } from "next/navigation";
import { createServerSupabase } from "@/lib/supabase/server";
import { sanitizeText } from "@/lib/validation";

export type SignInState = { error?: string; email?: string };

function safeNextPath(value: FormDataEntryValue | null): string {
  const path = typeof value === "string" ? value : "";
  // Only allow internal dashboard paths (blocks open redirects like //evil.com).
  return /^\/admin(\/[A-Za-z0-9\-_/]*)?$/.test(path) && !path.startsWith("/admin/login")
    ? path
    : "/admin";
}

export async function signIn(_prev: SignInState, formData: FormData): Promise<SignInState> {
  const email = sanitizeText(formData.get("email")).toLowerCase().slice(0, 254);
  const password = typeof formData.get("password") === "string" ? String(formData.get("password")) : "";

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || password.length < 6 || password.length > 128) {
    return { error: "Enter a valid email address and password.", email };
  }

  const supabase = await createServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });

  if (error || !data.user) {
    return { error: "Invalid email or password.", email };
  }

  const { data: manager } = await supabase
    .from("managers")
    .select("user_id")
    .eq("user_id", data.user.id)
    .maybeSingle();

  if (!manager) {
    await supabase.auth.signOut();
    return { error: "This account does not have dashboard access.", email };
  }

  redirect(safeNextPath(formData.get("next")));
}

export async function signOut() {
  const supabase = await createServerSupabase();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
