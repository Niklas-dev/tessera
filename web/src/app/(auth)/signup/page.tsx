"use client";

import { useActionState } from "react";
import Link from "next/link";
import { signup, type AuthState } from "../actions";

export default function SignupPage() {
  const [state, action, pending] = useActionState<AuthState, FormData>(signup, {});

  return (
    <div>
      <div className="lg:hidden mb-8">
        <p className="font-display text-2xl text-ink">Tessera</p>
      </div>
      <p className="eyebrow mb-2">Get started</p>
      <h2 className="font-display text-3xl tracking-tight text-ink mb-1">
        Create your workspace
      </h2>
      <p className="text-dim text-sm mb-8">
        You&apos;ll get an API token to push CBOMs straight from the scanner.
      </p>

      <form action={action} className="space-y-4">
        <div>
          <label className="eyebrow mb-2 block" htmlFor="email">
            Work email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="input font-mono text-sm"
            placeholder="you@company.com"
          />
        </div>
        <div>
          <label className="eyebrow mb-2 block" htmlFor="password">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            className="input font-mono text-sm"
            placeholder="At least 8 characters"
          />
        </div>

        {state.error && (
          <p className="text-sm text-crit bg-[rgba(192,31,31,0.06)] border border-[rgba(192,31,31,0.25)] rounded-[3px] px-3 py-2">
            {state.error}
          </p>
        )}

        <button type="submit" disabled={pending} className="btn-primary w-full justify-center disabled:opacity-60">
          {pending ? "Creating…" : "Create workspace"}
        </button>
      </form>

      <p className="text-sm text-dim mt-6">
        Already have an account?{" "}
        <Link href="/login" className="text-brand hover:underline underline-offset-4">
          Sign in
        </Link>
      </p>
    </div>
  );
}
