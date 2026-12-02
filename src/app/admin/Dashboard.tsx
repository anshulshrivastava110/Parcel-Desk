"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Eye,
  FolderKanban,
  Inbox,
  Loader2,
  PackageCheck,
  PackageOpen,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Modal } from "@/components/Modal";
import { formatDateTime, startOfLast7Days, startOfToday } from "@/lib/dates";

export type ParcelRow = {
  id: string;
  refCode: string;
  itemName: string;
  quantity: number;
  sender: string;
  recipient: string;
  courier: string;
  trackingNumber: string;
  project: string;
  notes: string;
  receivedAt: string;
  receivedBy: string;
  collectedAt: string | null;
  collectedBy: string;
};

type Stats = { today: number; inStore: number; week: number; projects: number };
type Range = "all" | "today" | "week";

const REFRESH_MS = 30_000;
const RANGE_LABEL: Record<Range, string> = { all: "All", today: "Today", week: "Last 7 days" };

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export function Dashboard({ parcels, stats, adminName }: { parcels: ParcelRow[]; stats: Stats; adminName: string }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<Range>("all");
  const [project, setProject] = useState("");
  const [viewing, setViewing] = useState<ParcelRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<{ ids: string[]; title: string } | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Keep the dashboard live while it's open.
  useEffect(() => {
    const t = setInterval(() => router.refresh(), REFRESH_MS);
    return () => clearInterval(t);
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const projects = useMemo(
    () => [...new Set(parcels.map((p) => p.project).filter(Boolean))].sort((a, b) => a.localeCompare(b)),
    [parcels],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const since = range === "today" ? startOfToday() : range === "week" ? startOfLast7Days() : null;
    return parcels.filter((p) => {
      if (since && new Date(p.receivedAt) < since) return false;
      if (project && p.project !== project) return false;
      if (!q) return true;
      return [p.itemName, p.sender, p.recipient, p.project, p.refCode, p.courier, p.trackingNumber, p.notes]
        .join(" ")
        .toLowerCase()
        .includes(q);
    });
  }, [parcels, query, range, project]);

  const hasFilters = Boolean(query || range !== "all" || project);
  const clearFilters = () => {
    setQuery("");
    setRange("all");
    setProject("");
  };

  const askDelete = (p: ParcelRow) => setPendingDelete({ ids: [p.id], title: `"${p.itemName}" (${p.refCode})` });

  const closeDelete = useCallback(() => {
    if (!deleting) {
      setPendingDelete(null);
      setDeleteError(null);
    }
  }, [deleting]);

  async function confirmDelete() {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const res = await fetch("/api/parcels", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: pendingDelete.ids }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setDeleteError(data.error ?? "Could not delete. Please try again.");
        return;
      }
      setToast(data.deleted === 1 ? "Parcel removed from dashboard" : `${data.deleted} parcels removed from dashboard`);
      if (pendingDelete.ids.length > 1) setProject("");
      setPendingDelete(null);
      setViewing(null);
      router.refresh();
    } catch {
      setDeleteError("Can't reach the server. Please try again.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div>
      {/* Page header */}
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[0.95rem] font-medium text-slate-500" suppressHydrationWarning>
            {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
          </p>
          <h1 className="mt-1 text-[1.75rem] font-bold tracking-tight text-slate-900 sm:text-4xl" suppressHydrationWarning>
            {greeting()}, {adminName.split(" ")[0]}
          </h1>
          <p className="mt-1.5 text-lg text-slate-500">Here&apos;s everything the logistics team has received.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard
          label="Received today"
          value={stats.today}
          icon={CalendarDays}
          tone="brand"
          active={range === "today"}
          onClick={() => setRange(range === "today" ? "all" : "today")}
        />
        <StatCard
          label="In store now"
          value={stats.inStore}
          icon={PackageOpen}
          tone="emerald"
          active={!hasFilters}
          onClick={clearFilters}
        />
        <StatCard
          label="Last 7 days"
          value={stats.week}
          icon={Inbox}
          tone="amber"
          active={range === "week"}
          onClick={() => setRange(range === "week" ? "all" : "week")}
        />
        <StatCard label="Active projects" value={stats.projects} icon={FolderKanban} tone="violet" />
      </div>

      {/* Toolbar */}
      <div className="card mt-7 p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
            <input
              className="input pl-12"
              placeholder="Search item, sender, receiver, ref no…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
            />
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="grid grid-cols-3 rounded-xl bg-slate-100 p-1">
              {(["all", "today", "week"] as Range[]).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`rounded-lg px-4 py-2 text-[0.95rem] font-semibold whitespace-nowrap transition ${
                    range === r ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  {RANGE_LABEL[r]}
                </button>
              ))}
            </div>
            <select
              className="input sm:w-56"
              value={project}
              onChange={(e) => setProject(e.target.value)}
              aria-label="Filter by project"
            >
              <option value="">All projects</option>
              {projects.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            {hasFilters && (
              <button className="btn btn-ghost" onClick={clearFilters}>
                <X className="h-5 w-5" /> Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Project completion bar */}
      {project && filtered.length > 0 && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex items-start gap-3 text-emerald-900">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-100 text-emerald-700">
              <PackageCheck className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-semibold">Project &ldquo;{project}&rdquo; complete?</span>
              <span className="block text-[0.95rem] text-emerald-800">
                Clear its {filtered.length} parcel{filtered.length === 1 ? "" : "s"} from the dashboard in one go.
              </span>
            </span>
          </div>
          <button
            className="btn btn-danger-soft shrink-0"
            onClick={() =>
              setPendingDelete({
                ids: filtered.map((p) => p.id),
                title: `all ${filtered.length} parcel${filtered.length === 1 ? "" : "s"} for "${project}"`,
              })
            }
          >
            <Trash2 className="h-5 w-5" /> Clear project
          </button>
        </div>
      )}

      {/* Results */}
      <div className="mt-6">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-xl font-bold text-slate-900">Parcels in store</h2>
          <span className="text-[0.95rem] text-slate-500">
            Showing <b className="text-slate-900">{filtered.length}</b> of {parcels.length}
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="card flex flex-col items-center px-6 py-16 text-center">
            <span className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-emerald-50 text-emerald-500">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <p className="text-xl font-semibold text-slate-900">
              {parcels.length === 0 ? "All clear: no parcels in store" : "No parcels match your filters"}
            </p>
            <p className="mt-1.5 text-slate-500">
              {parcels.length === 0
                ? "New parcels from the logistics team will appear here automatically."
                : "Try a different search, or clear the filters."}
            </p>
            {hasFilters && parcels.length > 0 && (
              <button className="btn btn-secondary mt-5" onClick={clearFilters}>
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop: table */}
            <div className="card hidden overflow-hidden lg:block">
              <table className="w-full table-fixed text-left">
                <thead className="border-b border-slate-200 bg-slate-50/80 text-sm font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="w-[32%] px-5 py-3.5">Parcel</th>
                    <th className="px-4 py-3.5">From</th>
                    <th className="px-4 py-3.5">For</th>
                    <th className="px-4 py-3.5">Project</th>
                    <th className="w-[13%] px-4 py-3.5">Received</th>
                    <th className="w-[12.5rem] px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((p) => (
                    <tr key={p.id} className="group transition hover:bg-brand-50/40">
                      <td className="px-5 py-4">
                        <button onClick={() => setViewing(p)} className="flex w-full items-center gap-4 text-left">
                          <Thumb id={p.id} className="h-16 w-16" />
                          <span className="min-w-0">
                            <span className="flex items-center gap-2">
                              <span className="truncate font-semibold text-slate-900 group-hover:text-brand-700">{p.itemName}</span>
                              {p.quantity > 1 && <span className="badge shrink-0 bg-slate-100 text-slate-700">×{p.quantity}</span>}
                            </span>
                            <span className="mt-1 block font-mono text-sm text-slate-400">{p.refCode}</span>
                          </span>
                        </button>
                      </td>
                      <td className="truncate px-4 py-4 text-slate-700">{p.sender}</td>
                      <td className="truncate px-4 py-4 font-medium text-slate-900">{p.recipient}</td>
                      <td className="px-4 py-4">
                        {p.project ? (
                          <span className="badge max-w-full bg-violet-50 text-violet-700">
                            <span className="truncate">{p.project}</span>
                          </span>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                      <td className="px-4 py-4">
                        <span className="block text-slate-700" suppressHydrationWarning>
                          {formatDateTime(p.receivedAt)}
                        </span>
                        <span className="block truncate text-sm text-slate-400">by {p.receivedBy}</span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          <button className="btn btn-secondary px-3.5" onClick={() => setViewing(p)}>
                            <Eye className="h-5 w-5" /> View
                          </button>
                          <button className="btn btn-danger-soft px-3" onClick={() => askDelete(p)} aria-label={`Delete ${p.itemName}`} title="Delete">
                            <Trash2 className="h-5 w-5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile & tablet: cards */}
            <ul className="grid gap-3 sm:grid-cols-2 lg:hidden">
              {filtered.map((p) => (
                <li key={p.id} className="card overflow-hidden">
                  <button onClick={() => setViewing(p)} className="flex w-full gap-4 p-4 text-left">
                    <Thumb id={p.id} className="h-24 w-24" />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className="line-clamp-2 text-lg font-semibold leading-snug text-slate-900">{p.itemName}</span>
                        {p.quantity > 1 && <span className="badge shrink-0 bg-slate-100 text-slate-700">×{p.quantity}</span>}
                      </span>
                      {p.project && (
                        <span className="badge mt-1.5 max-w-full bg-violet-50 text-violet-700">
                          <span className="truncate">{p.project}</span>
                        </span>
                      )}
                      <span className="mt-2 block truncate text-[0.95rem] text-slate-600">
                        <span className="text-slate-400">From</span> {p.sender}
                      </span>
                      <span className="block truncate text-[0.95rem] text-slate-600">
                        <span className="text-slate-400">For</span> <b className="font-semibold text-slate-800">{p.recipient}</b>
                      </span>
                    </span>
                  </button>
                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/60 px-4 py-2.5">
                    <span className="min-w-0 truncate text-sm text-slate-500" suppressHydrationWarning>
                      {formatDateTime(p.receivedAt)} · {p.receivedBy}
                    </span>
                    <div className="flex shrink-0 gap-2">
                      <button className="btn btn-secondary min-h-10 px-3 py-1.5" onClick={() => setViewing(p)} aria-label="View details">
                        <Eye className="h-5 w-5" />
                      </button>
                      <button className="btn btn-danger-soft min-h-10 px-3 py-1.5" onClick={() => askDelete(p)} aria-label="Delete">
                        <Trash2 className="h-5 w-5" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>

      {/* Details */}
      <Modal open={!!viewing} onClose={() => setViewing(null)} title={viewing?.itemName} size="lg">
        {viewing && (
          <div className="grid gap-6 p-5 sm:p-6 md:grid-cols-2">
            <a href={`/api/parcels/${viewing.id}/photo`} target="_blank" rel="noreferrer" className="block">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/parcels/${viewing.id}/photo`}
                alt={viewing.itemName}
                className="max-h-[55vh] w-full rounded-2xl border border-slate-200 bg-slate-50 object-contain"
              />
              <span className="mt-2 block text-center text-sm text-slate-400">Tap photo to open full size</span>
            </a>
            <div className="flex flex-col">
              <span className="badge self-start bg-slate-100 font-mono text-slate-700">{viewing.refCode}</span>
              <dl className="mt-3 divide-y divide-slate-100">
                <Detail label="Quantity" value={viewing.quantity} />
                <Detail label="From" value={viewing.sender} />
                <Detail label="For" value={viewing.recipient} />
                <Detail label="Project" value={viewing.project} />
                <Detail label="Courier" value={viewing.courier} />
                <Detail label="Tracking no." value={viewing.trackingNumber} />
                <Detail label="Received" value={<span suppressHydrationWarning>{formatDateTime(viewing.receivedAt)}</span>} />
                <Detail label="Logged by" value={viewing.receivedBy} />
                <Detail label="Collected" value={viewing.collectedAt ? <span suppressHydrationWarning>{viewing.collectedBy} · {formatDateTime(viewing.collectedAt)}</span> : "Still in store"} />
              </dl>
              {viewing.notes && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
                  <div className="mb-1 text-sm font-bold uppercase tracking-wider text-amber-700">Notes</div>
                  <p className="whitespace-pre-wrap">{viewing.notes}</p>
                </div>
              )}
              <button className="btn btn-danger-soft mt-6 w-full" onClick={() => askDelete(viewing)}>
                <Trash2 className="h-5 w-5" /> Delete parcel
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Confirm delete */}
      <Modal open={!!pendingDelete} onClose={closeDelete} size="sm">
        {pendingDelete && (
          <div className="p-6 text-center sm:p-8">
            <span className="mx-auto mb-5 grid h-16 w-16 place-items-center rounded-full bg-red-50 text-red-600 ring-8 ring-red-50/50">
              <Trash2 className="h-8 w-8" />
            </span>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Delete from dashboard?</h2>
            <p className="mt-2 text-lg text-slate-500">
              This removes {pendingDelete.title}. Do this once the project is complete.
            </p>
            {deleteError && <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-red-700">{deleteError}</p>}
            <div className="mt-7 grid grid-cols-2 gap-3">
              <button className="btn btn-secondary btn-lg text-base" onClick={closeDelete} disabled={deleting}>
                Cancel
              </button>
              <button className="btn btn-danger btn-lg text-base" onClick={confirmDelete} disabled={deleting}>
                {deleting && <Loader2 className="h-5 w-5 animate-spin" />}
                Delete
              </button>
            </div>
          </div>
        )}
      </Modal>

      {toast && (
        <div
          role="status"
          className="sticky-above-tabbar fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2.5 rounded-2xl bg-slate-900 px-5 py-3.5 font-medium text-white shadow-2xl max-md:bottom-24"
        >
          <CheckCircle2 className="h-5 w-5 text-emerald-400" /> {toast}
        </div>
      )}
    </div>
  );
}

function Thumb({ id, className }: { id: string; className: string }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`/api/parcels/${id}/photo`}
      alt=""
      loading="lazy"
      className={`${className} shrink-0 rounded-xl bg-slate-100 object-cover ring-1 ring-slate-200`}
    />
  );
}

const TONES = {
  brand: { icon: "bg-brand-50 text-brand-600", bar: "bg-brand-500" },
  emerald: { icon: "bg-emerald-50 text-emerald-600", bar: "bg-emerald-500" },
  amber: { icon: "bg-amber-50 text-amber-600", bar: "bg-amber-500" },
  violet: { icon: "bg-violet-50 text-violet-600", bar: "bg-violet-500" },
};

function StatCard({
  label,
  value,
  icon: Icon,
  tone,
  active,
  onClick,
}: {
  label: string;
  value: number;
  icon: React.ComponentType<{ className?: string }>;
  tone: keyof typeof TONES;
  active?: boolean;
  onClick?: () => void;
}) {
  const Tag = onClick ? "button" : "div";
  return (
    <Tag
      onClick={onClick}
      className={`card relative overflow-hidden p-4 text-left transition sm:p-5 ${
        onClick ? "cursor-pointer hover:-translate-y-0.5 hover:shadow-lg" : ""
      } ${active ? "border-brand-300 ring-2 ring-brand-100" : ""}`}
    >
      <span className={`absolute inset-x-0 top-0 h-1 ${TONES[tone].bar} ${active ? "opacity-100" : "opacity-0"} transition`} />
      <span className="flex items-start justify-between gap-2">
        <span className="text-[0.95rem] font-medium text-slate-500">{label}</span>
        <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${TONES[tone].icon}`}>
          <Icon className="h-5 w-5" />
        </span>
      </span>
      <span className="mt-2 block text-4xl font-bold tracking-tight text-slate-900 tabular-nums">{value}</span>
    </Tag>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex gap-4 py-3">
      <dt className="w-28 shrink-0 text-slate-500">{label}</dt>
      <dd className="min-w-0 break-words font-semibold text-slate-900">{value || <span className="font-normal text-slate-300">—</span>}</dd>
    </div>
  );
}
