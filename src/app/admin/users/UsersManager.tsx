"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle, Check, ChevronRight, KeyRound, Loader2, Plus, Power, ShieldCheck, UserRound } from "lucide-react";
import { Modal } from "@/components/Modal";

type User = { id: string; name: string; email: string; role: string; active: boolean };
type Role = "ADMIN" | "LOGISTICS";

function initials(name: string) {
  return name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function avatarTone(u: User) {
  if (!u.active) return "bg-slate-200 text-slate-500";
  return u.role === "ADMIN" ? "bg-violet-100 text-violet-700" : "bg-brand-100 text-brand-700";
}

/** PATCH /api/users/:id and return an error message, or null on success. */
async function updateUser(id: string, body: Record<string, unknown>): Promise<{ error: string | null; fieldErrors?: Record<string, string[]> }> {
  const res = await fetch(`/api/users/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => null);
  if (!res) return { error: "Can't reach the server. Please try again." };
  if (res.ok) return { error: null };
  const data = await res.json().catch(() => ({}));
  return { error: data.error ?? "Could not update this account.", fieldErrors: data.fieldErrors };
}

export function UsersManager({ users, currentUserId }: { users: User[]; currentUserId: string }) {
  const router = useRouter();
  const [adding, setAdding] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Read from props so the panel shows fresh data after router.refresh().
  const selected = users.find((u) => u.id === selectedId) ?? null;
  const activeCount = users.filter((u) => u.active).length;
  const logisticsCount = users.filter((u) => u.active && u.role === "LOGISTICS").length;

  return (
    <div>
      <div className="mb-5 flex items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-[1.75rem]">Team</h1>
          <p className="mt-0.5 text-slate-500">
            {activeCount} active · {logisticsCount} logistics
          </p>
        </div>
        <button className="btn btn-primary shrink-0" onClick={() => setAdding(true)}>
          <Plus className="h-5 w-5" /> Add person
        </button>
      </div>

      <ul className="card divide-y divide-slate-100 overflow-hidden">
        {users.map((u) => (
          <li key={u.id}>
            <button
              onClick={() => setSelectedId(u.id)}
              className={`group flex w-full items-center gap-3 px-4 py-3 text-left transition hover:bg-brand-50/40 focus-visible:bg-brand-50/60 focus-visible:outline-none sm:gap-4 sm:px-5 ${
                u.active ? "" : "bg-slate-50/70"
              }`}
            >
              <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-bold ${avatarTone(u)}`}>
                {initials(u.name)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <span className={`truncate font-semibold ${u.active ? "text-slate-900" : "text-slate-500"}`}>{u.name}</span>
                  {u.id === currentUserId && <span className="shrink-0 text-xs font-medium text-slate-400">(you)</span>}
                </span>
                <span className="flex items-center gap-1.5 text-sm text-slate-500">
                  <span className={`font-medium ${u.role === "ADMIN" ? "text-violet-600" : "text-brand-600"}`}>
                    {u.role === "ADMIN" ? "Admin" : "Logistics"}
                  </span>
                  {!u.active && <span className="font-medium text-slate-400">· Inactive</span>}
                  <span className="truncate max-sm:hidden">· {u.email}</span>
                </span>
                <span className="block truncate text-sm text-slate-400 sm:hidden">{u.email}</span>
              </span>
              <span className="flex shrink-0 items-center gap-1 text-sm font-medium text-slate-400 group-hover:text-brand-600">
                <span className="max-sm:hidden">Manage</span>
                <ChevronRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
              </span>
            </button>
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

      <Modal open={!!selected} onClose={() => setSelectedId(null)} title="Team member" size="sm">
        {selected && (
          <PersonPanel key={selected.id} user={selected} isSelf={selected.id === currentUserId} onChanged={() => router.refresh()} />
        )}
      </Modal>
    </div>
  );
}

/** Everything you can do with one account: edit details, set a password, turn access on/off. */
function PersonPanel({ user, isSelf, onChanged }: { user: User; isSelf: boolean; onChanged: () => void }) {
  // Details
  const [name, setName] = useState(user.name);
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState<Role>(user.role === "ADMIN" ? "ADMIN" : "LOGISTICS");
  const [detailsBusy, setDetailsBusy] = useState(false);
  const [detailsMsg, setDetailsMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});
  const dirty = name.trim() !== user.name || email.trim().toLowerCase() !== user.email || role !== user.role;

  // Password
  const [password, setPassword] = useState("");
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState<{ ok: boolean; text: string } | null>(null);

  // Access
  const [accessBusy, setAccessBusy] = useState(false);
  const [accessErr, setAccessErr] = useState<string | null>(null);

  async function saveDetails(e: React.FormEvent) {
    e.preventDefault();
    setDetailsBusy(true);
    setDetailsMsg(null);
    setFieldErrors({});
    const body: Record<string, string> = {};
    if (name.trim() !== user.name) body.name = name;
    if (email.trim().toLowerCase() !== user.email) body.email = email;
    if (role !== user.role) body.role = role;
    const r = await updateUser(user.id, body);
    setDetailsBusy(false);
    if (r.error) {
      setFieldErrors(r.fieldErrors ?? {});
      setDetailsMsg({ ok: false, text: r.error });
      return;
    }
    setDetailsMsg({ ok: true, text: "Details saved" });
    onChanged();
  }

  async function savePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwBusy(true);
    setPwMsg(null);
    const r = await updateUser(user.id, { password });
    setPwBusy(false);
    if (r.error) {
      setPwMsg({ ok: false, text: r.error });
      return;
    }
    setPassword("");
    setPwMsg({ ok: true, text: `Password updated. Share it with ${user.name.split(" ")[0]} privately.` });
  }

  async function toggleAccess() {
    setAccessBusy(true);
    setAccessErr(null);
    const r = await updateUser(user.id, { active: !user.active });
    setAccessBusy(false);
    if (r.error) setAccessErr(r.error);
    else onChanged();
  }

  return (
    <div>
      {/* Who */}
      <div className="flex items-center gap-4 px-5 pt-5 sm:px-6">
        <span className={`grid h-14 w-14 shrink-0 place-items-center rounded-full text-lg font-bold ${avatarTone(user)}`}>
          {initials(user.name)}
        </span>
        <div className="min-w-0">
          <div className="truncate text-lg font-bold text-slate-900">
            {user.name} {isSelf && <span className="text-sm font-medium text-slate-400">(you)</span>}
          </div>
          <div className="flex items-center gap-2 text-sm">
            <span className={`font-medium ${user.role === "ADMIN" ? "text-violet-600" : "text-brand-600"}`}>
              {user.role === "ADMIN" ? "Admin" : "Logistics"}
            </span>
            <span className="text-slate-300">·</span>
            <span className={`inline-flex items-center gap-1.5 font-medium ${user.active ? "text-emerald-600" : "text-slate-400"}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${user.active ? "bg-emerald-500" : "bg-slate-400"}`} />
              {user.active ? "Can sign in" : "Inactive"}
            </span>
          </div>
        </div>
      </div>

      {/* Details */}
      <form onSubmit={saveDetails} className="space-y-4 p-5 sm:p-6" noValidate>
        <PanelHeading>Details</PanelHeading>
        <div>
          <label className="label" htmlFor="p-name">Full name</label>
          <input id="p-name" className={`input ${fieldErrors.name ? "input-error" : ""}`} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} />
          {fieldErrors.name && <span className="field-error">{fieldErrors.name[0]}</span>}
        </div>
        <div>
          <label className="label" htmlFor="p-email">Email (used to sign in)</label>
          <input id="p-email" type="email" className={`input ${fieldErrors.email ? "input-error" : ""}`} value={email} onChange={(e) => setEmail(e.target.value)} />
          {fieldErrors.email && <span className="field-error">{fieldErrors.email[0]}</span>}
        </div>
        <div>
          <span className="label">Role</span>
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
            {(
              [
                { value: "LOGISTICS", label: "Logistics", icon: UserRound },
                { value: "ADMIN", label: "Admin", icon: ShieldCheck },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                disabled={isSelf}
                onClick={() => setRole(opt.value)}
                className={`flex items-center justify-center gap-2 rounded-lg py-2 text-sm font-semibold transition disabled:cursor-not-allowed ${
                  role === opt.value ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <opt.icon className="h-4 w-4" /> {opt.label}
              </button>
            ))}
          </div>
          <p className="hint">
            {isSelf ? "You can't change your own role." : role === "ADMIN" ? "Sees the dashboard and manages the team." : "Logs parcels from the logistics screen."}
          </p>
        </div>
        <div className="flex items-center justify-end gap-3">
          {detailsMsg && <StatusText {...detailsMsg} />}
          <button className="btn btn-primary min-h-10 px-4 py-2 text-sm" disabled={!dirty || detailsBusy}>
            {detailsBusy && <Loader2 className="h-4 w-4 animate-spin" />} Save details
          </button>
        </div>
      </form>

      {/* Password */}
      <form onSubmit={savePassword} className="space-y-3 border-t border-slate-100 p-5 sm:p-6" noValidate>
        <PanelHeading>Password</PanelHeading>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              className="input pl-10"
              placeholder="New password (8+ characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              autoComplete="off"
              aria-label="New password"
            />
          </div>
          <button className="btn btn-secondary shrink-0 px-4" disabled={pwBusy || password.length < 8}>
            {pwBusy && <Loader2 className="h-4 w-4 animate-spin" />} Update
          </button>
        </div>
        {pwMsg && <StatusText {...pwMsg} />}
      </form>

      {/* Access */}
      {!isSelf && (
        <div className="border-t border-slate-100 p-5 sm:p-6">
          <PanelHeading>Access</PanelHeading>
          <div className="mt-3 flex items-center justify-between gap-4">
            <p className="text-sm text-slate-500">
              {user.active
                ? "Deactivate when someone leaves. They can't sign in, but their parcels stay."
                : "This account is turned off. Activate it to let them sign in again."}
            </p>
            <button
              onClick={toggleAccess}
              disabled={accessBusy}
              className={`btn shrink-0 min-h-10 px-4 py-2 text-sm ${user.active ? "btn-danger-soft" : "btn-secondary text-emerald-700"}`}
            >
              {accessBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Power className="h-4 w-4" />}
              {user.active ? "Deactivate" : "Activate"}
            </button>
          </div>
          {accessErr && <div className="mt-3"><StatusText ok={false} text={accessErr} /></div>}
        </div>
      )}
    </div>
  );
}

function PanelHeading({ children }: { children: React.ReactNode }) {
  return <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">{children}</h3>;
}

function StatusText({ ok, text }: { ok: boolean; text: string }) {
  return (
    <p role={ok ? "status" : "alert"} className={`flex items-center gap-1.5 text-sm font-medium ${ok ? "text-emerald-600" : "text-red-600"}`}>
      {ok ? <Check className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
      {text}
    </p>
  );
}

function AddUserForm({ onDone }: { onDone: () => void }) {
  const [errors, setErrors] = useState<Record<string, string[] | undefined>>({});
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [role, setRole] = useState<"LOGISTICS" | "ADMIN">("LOGISTICS");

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
              { value: "LOGISTICS", title: "Logistics", text: "Logs parcels", icon: UserRound },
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

