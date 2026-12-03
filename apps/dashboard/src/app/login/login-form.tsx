"use client";

import { useActionState } from "react";
import { login, type LoginState } from "./actions";

const field =
  "w-full rounded-xl border border-outline bg-background px-4 py-3 text-ink outline-none transition focus:border-primary focus:ring-2 focus:ring-primary-soft";

export function LoginForm({ from }: { from?: string }) {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, { email: "" });

  return (
    <form action={action} className="space-y-5" noValidate>
      <input type="hidden" name="from" value={from ?? "/"} />
      <div className="space-y-2">
        <label htmlFor="email" className="block text-sm font-medium">
          البريد الإلكتروني
        </label>
        <input
          id="email"
          name="email"
          type="email"
          dir="ltr"
          autoComplete="username"
          required
          defaultValue={state.email}
          aria-invalid={!!state.error}
          aria-describedby={state.error ? "login-error" : undefined}
          className={`${field} text-left`}
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="password" className="block text-sm font-medium">
          كلمة المرور
        </label>
        <input
          id="password"
          name="password"
          type="password"
          dir="ltr"
          autoComplete="current-password"
          required
          aria-invalid={!!state.error}
          aria-describedby={state.error ? "login-error" : undefined}
          className={`${field} text-left`}
        />
      </div>
      {state.error && (
        <p id="login-error" role="alert" className="rounded-lg bg-error-soft px-4 py-3 text-sm text-error">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-xl bg-primary px-4 py-3 font-semibold text-white transition hover:bg-primary-light disabled:opacity-60"
      >
        {pending ? "جارٍ الدخول…" : "تسجيل الدخول"}
      </button>
    </form>
  );
}
