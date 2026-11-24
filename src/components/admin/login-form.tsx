"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, type SignInState } from "@/lib/admin/actions/auth";
import { SubmitButton } from "./submit-button";
import { FormMessage } from "./form-message";

export function LoginForm() {
  const next = useSearchParams().get("next") ?? "";
  const [state, action] = useActionState<SignInState, FormData>(signIn, {});

  return (
    <form action={action} className="mt-6 space-y-4" noValidate={false}>
      <input type="hidden" name="next" value={next} />
      {state.error && <FormMessage type="error">{state.error}</FormMessage>}
      <div>
        <label htmlFor="email" className="field-label">Email</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          maxLength={254}
          defaultValue={state.email}
          className="field-input"
        />
      </div>
      <div>
        <label htmlFor="password" className="field-label">Password</label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          minLength={6}
          maxLength={128}
          className="field-input"
        />
      </div>
      <SubmitButton className="w-full" pendingLabel="Signing in…">Sign in</SubmitButton>
    </form>
  );
}
