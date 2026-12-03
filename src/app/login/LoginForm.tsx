"use client";

import { useState } from "react";
import { AlertCircle, ArrowRight, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";

export function LoginForm({ next }: { next?: string }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    const form = new FormData(e.currentTarget);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.get("email"), password: form.get("password") }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Sign in failed. Please try again.");
        setBusy(false);
        return;
      }
      window.location.href = next ?? data.redirectTo ?? "/";
    } catch {
      setError("Can't reach the server. Check your connection.");
      setBusy(false);
    }
  }

  return (
    // method="post" so that if JS ever fails to load, the password never ends up in the URL.
    <form onSubmit={onSubmit} method="post" className="space-y-4" noValidate>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-[1.1rem] w-[1.1rem] -translate-y-1/2 text-slate-400" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="username"
            required
            className="input border-slate-200 bg-slate-50/70 py-3 pl-11 hover:border-slate-300 focus:bg-white"
            placeholder="you@company.com"
          />
        </div>
      </div>
      <div>
        <label htmlFor="password" className="label">Password</label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-[1.1rem] w-[1.1rem] -translate-y-1/2 text-slate-400" />
          <input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            required
            className="input border-slate-200 bg-slate-50/70 py-3 pl-11 pr-12 hover:border-slate-300 focus:bg-white"
            placeholder="Enter your password"
          />
          <button
            type="button"
            onClick={() => setShowPassword((s) => !s)}
            className="absolute right-2 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-[0.95rem] font-medium text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          {error}
        </p>
      )}
      <button type="submit" className="btn btn-primary group w-full !mt-6 min-h-12 bg-gradient-to-b from-brand-500 to-brand-600 hover:-translate-y-px hover:from-brand-600 hover:to-brand-700 active:translate-y-0" disabled={busy}>
        {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : null}
        {busy ? "Signing in…" : "Sign in"}
        {!busy && <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />}
      </button>
    </form>
  );
}
