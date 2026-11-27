"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, CheckCircle2, KeyRound, Loader2, Plus, Power, ShieldCheck, UserRound } from "lucide-react";
import { Modal } from "@/components/Modal";

type User = { id: string; name: string; email: string; role: string; active: boolean };

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function UsersManager({ users, currentUserId }: { users: User[]; currentUserId: string }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [resetFor, setResetFor] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const activeCount = users.filter((u) => u.active).length;
  const conciergeCount = users.filter((u) => u.active && u.role === "CONCIERGE").length;

  async function toggleActive(u: User) {
    setBusyId(u.id);
    setError(null);
    const res = await fetch(`/api/users/${u.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !u.active }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    if (!res || !res.ok) setError(data.error ?? "Could not update this account.");
    setBusyId(null);
    router.refresh();
  }

  return (
    <div>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[1.75rem] font-bold tracking-tight text-slate-900 sm:text-4xl">Team</h1>
          <p className="mt-1.5 text-lg text-slate-500">
            {activeCount} active account{activeCount === 1 ? "" : "s"} · {conciergeCount} concierge
          </p>
        </div>
        <button className="btn btn-primary" onClick={() => setAdding(true)}>
          <Plus className="h-5 w-5" /> Add person
        </button>
      </div>

      {error && (
        <p className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" /> {error}
        </p>
      )}

      <ul className="card divide-y divide-slate-100 overflow-hidden">
        {users.map((u) => (
          <li
            key={u.id}
            className={`flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5 ${u.active ? "" : "bg-slate-50/70"}`}
          >
            <div className="flex min-w-0 flex-1 items-center gap-4">
              <span
                className={`grid h-12 w-12 shrink-0 place-items-center rounded-full text-base font-bold ${
                  !u.active
                    ? "bg-slate-200 text-slate-500"
                    : u.role === "ADMIN"
                      ? "bg-violet-100 text-violet-700"
                      : "bg-brand-100 text-brand-700"
                }`}
              >
                {initials(u.name)}
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={`text-lg font-semibold ${u.active ? "text-slate-900" : "text-slate-500"}`}>{u.name}</span>
                  {u.id === currentUserId && <span className="badge bg-slate-100 text-slate-600">You</span>}
                  <span
                    className={`badge ${u.role === "ADMIN" ? "bg-violet-50 text-violet-700" : "bg-brand-50 text-brand-700"}`}
                  >
                    {u.role === "ADMIN" ? <ShieldCheck className="h-4 w-4" /> : <UserRound className="h-4 w-4" />}
                    {u.role === "ADMIN" ? "Admin" : "Concierge"}
                  </span>
                  {!u.active && <span className="badge bg-slate-200 text-slate-600">Inactive</span>}
                </div>
                <div className="mt-0.5 truncate text-slate-500">{u.email}</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex">
              <button className="btn btn-secondary" onClick={() => setResetFor(u)}>
                <KeyRound className="h-5 w-5" /> Reset password
              </button>
              {u.id !== currentUserId && (
                <button
                  className={`btn ${u.active ? "btn-danger-soft" : "btn-secondary"}`}
                  disabled={busyId === u.id}
                  onClick={() => toggleActive(u)}
                >
                  {busyId === u.id ? <Loader2 className="h-5 w-5 animate-spin" /> : <Power className="h-5 w-5" />}
                  {u.active ? "Deactivate" : "Activate"}
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>

      <Modal open={adding} onClose={() => setAdding(false)} title="Add a person" size="sm">
        <AddUserForm
          onDone={() => {
            setAdding(false);
            router.refresh();
          }}
        />
      </Modal>

      <Modal open={!!resetFor} onClose={() => setResetFor(null)} title="Reset password" size="sm">
        {resetFor && <ResetPasswordForm user={resetFor} onDone={() => setResetFor(null)} />}
      </Modal>
    </div>
  );
}

function AddUserForm({ onDone }: { onDone: () => void }) {
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState<"CONCIERGE" | "ADMIN">("CONCIERGE");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const f = new FormData(e.currentTarget);
    const res = await fetch("/api/users", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...Object.fromEntries(f), role }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) {
      setErrors(data.fieldErrors ?? {});
      setError(data.error ?? "Could not add this person.");
      return;
    }
    onDone();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6" noValidate>
      <div>
        <span className="label">Role</span>
        <div className="grid grid-cols-2 gap-3">
          {(
            [
              { value: "CONCIERGE", title: "Concierge", text: "Logs parcels", icon: UserRound },
              { value: "ADMIN", title: "Admin", text: "Dashboard & team", icon: ShieldCheck },
            ] as const
          ).map((opt) => (
            <button
              type="button"
              key={opt.value}
              onClick={() => setRole(opt.value)}
              className={`rounded-xl border-2 p-3 text-left transition ${
                role === opt.value ? "border-brand-500 bg-brand-50" : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <opt.icon className={`h-5 w-5 ${role === opt.value ? "text-brand-600" : "text-slate-400"}`} />
              <span className="mt-1.5 block font-semibold text-slate-900">{opt.title}</span>
              <span className="block text-sm text-slate-500">{opt.text}</span>
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="label" htmlFor="u-name">Full name</label>
        <input id="u-name" name="name" className={`input ${errors.name ? "input-error" : ""}`} required />
        {errors.name && <span className="field-error">{errors.name[0]}</span>}
      </div>
      <div>
        <label className="label" htmlFor="u-email">Email</label>
        <input id="u-email" name="email" type="email" className={`input ${errors.email ? "input-error" : ""}`} required />
        {errors.email ? <span className="field-error">{errors.email[0]}</span> : <p className="hint">They&apos;ll use this to sign in.</p>}
      </div>
      <div>
        <label className="label" htmlFor="u-pass">Temporary password</label>
        <input
          id="u-pass"
          name="password"
          type="text"
          className={`input ${errors.password ? "input-error" : ""}`}
          minLength={8}
          required
          autoComplete="off"
        />
        {errors.password ? <span className="field-error">{errors.password[0]}</span> : <p className="hint">At least 8 characters. Share it with them privately.</p>}
      </div>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">{error}</p>}
      <button className="btn btn-primary btn-lg w-full" disabled={busy}>
        {busy && <Loader2 className="h-5 w-5 animate-spin" />} Add person
      </button>
    </form>
  );
}

function ResetPasswordForm({ user, onDone }: { user: User; onDone: () => void }) {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const password = new FormData(e.currentTarget).get("password");
    const res = await fetch(`/api/users/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    }).catch(() => null);
    const data = res ? await res.json().catch(() => ({})) : {};
    setBusy(false);
    if (!res || !res.ok) {
      setError(data.error ?? "Could not reset the password.");
      return;
    }
    setDone(true);
  }

  if (done) {
    return (
      <div className="flex flex-col items-center p-6 text-center">
        <CheckCircle2 className="h-12 w-12 text-emerald-500" />
        <p className="mt-3 text-lg text-slate-700">
          Password updated for <b>{user.name}</b>.
        </p>
        <button className="btn btn-primary btn-lg mt-6 w-full" onClick={onDone}>
          Done
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="space-y-5 p-5 sm:p-6" noValidate>
      <p className="text-slate-600">
        Set a new password for <b className="text-slate-900">{user.name}</b>.
      </p>
      <div>
        <label className="label" htmlFor="r-pass">New password</label>
        <input id="r-pass" name="password" type="text" className="input" placeholder="At least 8 characters" minLength={8} autoComplete="off" />
      </div>
      {error && <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-red-700">{error}</p>}
      <button className="btn btn-primary btn-lg w-full" disabled={busy}>
        {busy && <Loader2 className="h-5 w-5 animate-spin" />} Save password
      </button>
    </form>
  );
}
