"use client";

import { useState } from "react";
import { AlertCircle, Check, Eye, EyeOff, Loader2, LogOut } from "lucide-react";
import { Modal } from "./Modal";

/** Header profile chip. Opens "My account": change your own password, or sign out. */
export function AccountMenu({ name, roleLabel, initials }: { name: string; roleLabel: string; initials: string }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex items-center gap-1 rounded-full transition hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-100"
        title="My account"
        aria-haspopup="dialog"
      >
        <span className="grid h-8 w-8 place-items-center rounded-full bg-brand-600 text-xs font-bold text-white">{initials}</span>
        <span className="hidden pl-1.5 pr-2 text-left leading-tight sm:block">
          <span className="block text-sm font-semibold text-slate-900">{name}</span>
          <span className="block text-[0.7rem] font-medium uppercase tracking-wide text-slate-400">{roleLabel}</span>
        </span>
      </button>

      <Modal open={open} onClose={() => setOpen(false)} title="My account" size="sm">
        {open && <AccountPanel name={name} roleLabel={roleLabel} initials={initials} />}
      </Modal>
    </>
  );
}

function AccountPanel({ name, roleLabel, initials }: { name: string; roleLabel: string; initials: string }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const [signingOut, setSigningOut] = useState(false);

  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    if (next !== confirm) return;
    setBusy(true);
    setMsg(null);
    setFieldErrors({});
    const res = await fetch("/api/account/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: current, newPassword: next }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) {
      setFieldErrors(data.fieldErrors ?? {});
      setMsg({ ok: false, text: res ? (data.error ?? "Could not change your password.") : "Can't reach the server. Please try again." });
      return;
    }
    setCurrent("");
    setNext("");
    setConfirm("");
    setMsg({ ok: true, text: "Password changed. Use the new one next time you sign in." });
  }

  async function signOut() {
    setSigningOut(true);
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
    window.location.href = "/login";
  }

  const type = show ? "text" : "password";
  // Only flag a mismatch once they've typed as much as the new password.
  const mismatch = confirm.length > 0 && confirm.length >= next.length && confirm !== next;

  return (
    <div>
      <div className="flex items-center gap-4 px-5 pt-5 sm:px-6">
        <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand-600 text-lg font-bold text-white">{initials}</span>
        <div className="min-w-0">
          <div className="truncate text-lg font-bold text-slate-900">{name}</div>
          <div className="text-sm font-medium text-brand-600">{roleLabel}</div>
        </div>
      </div>

      <form onSubmit={changePassword} className="space-y-4 p-5 sm:p-6" noValidate>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">Change password</h3>
          <button
            type="button"
            onClick={() => setShow((s) => !s)}
            className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-slate-800"
          >
            {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />} {show ? "Hide" : "Show"}
          </button>
        </div>
        <div>
          <label className="label" htmlFor="acc-current">Current password</label>
          <input
            id="acc-current"
            type={type}
            autoComplete="current-password"
            className={`input ${fieldErrors.currentPassword ? "input-error" : ""}`}
            value={current}
            onChange={(e) => setCurrent(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="acc-new">New password</label>
          <input
            id="acc-new"
            type={type}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            className={`input ${fieldErrors.newPassword ? "input-error" : ""}`}
            value={next}
            onChange={(e) => setNext(e.target.value)}
          />
          {fieldErrors.newPassword && <span className="field-error">{fieldErrors.newPassword[0]}</span>}
        </div>
        <div>
          <label className="label" htmlFor="acc-confirm">Re-enter new password</label>
          <input
            id="acc-confirm"
            type={type}
            autoComplete="new-password"
            className={`input ${mismatch ? "input-error" : ""}`}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
          />
          {mismatch ? (
            <span className="field-error">Passwords don&apos;t match</span>
          ) : (
            confirm.length >= 8 &&
            confirm === next && (
              <span className="mt-1.5 flex items-center gap-1 text-sm font-medium text-emerald-600">
                <Check className="h-4 w-4" /> Passwords match
              </span>
            )
          )}
        </div>
        {msg && (
          <p role={msg.ok ? "status" : "alert"} className={`flex items-start gap-1.5 text-sm font-medium ${msg.ok ? "text-emerald-600" : "text-red-600"}`}>
            {msg.ok ? <Check className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />}
            {msg.text}
          </p>
        )}
        <button className="btn btn-primary w-full" disabled={busy || !current || next.length < 8 || confirm !== next}>
          {busy && <Loader2 className="h-5 w-5 animate-spin" />} Save new password
        </button>
      </form>

      <div className="border-t border-slate-100 p-5 sm:p-6">
        <button className="btn btn-danger-soft w-full" onClick={signOut} disabled={signingOut}>
          {signingOut ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogOut className="h-5 w-5" />} Sign out
        </button>
      </div>
    </div>
  );
}
