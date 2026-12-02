"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, ClipboardList, HandHelping, Loader2 } from "lucide-react";
import { Modal } from "@/components/Modal";
import { formatTime } from "@/lib/dates";

type Item = {
  id: string;
  refCode: string;
  itemName: string;
  recipient: string;
  sender: string;
  receivedAt: string;
  collectedAt: string | null;
  collectedBy: string;
};

export function TodayList({ items }: { items: Item[] }) {
  const router = useRouter();
  const [target, setTarget] = useState<Item | null>(null);
  const [who, setWho] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const waiting = items.filter((i) => !i.collectedAt).length;

  function open(p: Item) {
    setTarget(p);
    setWho(p.recipient);
    setError(null);
  }

  async function confirm() {
    if (!target) return;
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/parcels/${target.id}/collect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collectedBy: who }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }
      setTarget(null);
      router.refresh();
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Your parcels</h2>
          <p className="text-sm text-slate-500">Waiting for pickup, plus today&apos;s entries</p>
        </div>
        <span className="grid h-10 min-w-10 place-items-center rounded-full bg-brand-600 px-3 text-base font-bold text-white" title="Waiting for pickup">
          {waiting}
        </span>
      </div>
      {items.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <span className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <ClipboardList className="h-7 w-7" />
          </span>
          <p className="font-semibold text-slate-700">Nothing here yet</p>
          <p className="mt-1 text-[0.95rem] text-slate-500">Parcels you submit will appear here.</p>
        </div>
      ) : (
        <ul className="max-h-[32rem] divide-y divide-slate-100 overflow-y-auto">
          {items.map((p) => (
            <li key={p.id} className="flex items-center gap-3.5 px-5 py-3.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/api/parcels/${p.id}/photo`}
                alt=""
                loading="lazy"
                className="h-14 w-14 shrink-0 rounded-xl bg-slate-100 object-cover ring-1 ring-slate-200"
              />
              <div className="min-w-0 flex-1">
                <div className="truncate font-semibold text-slate-900">{p.itemName}</div>
                <div className="truncate text-[0.95rem] text-slate-500">For {p.recipient}</div>
                <div className="mt-0.5 flex items-center gap-2 text-sm text-slate-400">
                  <span suppressHydrationWarning>{formatTime(p.receivedAt)}</span>
                  <span>·</span>
                  <span className="font-mono">{p.refCode}</span>
                </div>
                {p.collectedAt && (
                  <div className="mt-1 flex items-center gap-1 text-sm font-medium text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" /> Received by {p.collectedBy}
                  </div>
                )}
              </div>
              {!p.collectedAt && (
                <button type="button" onClick={() => open(p)} className="btn shrink-0 text-sm">
                  <HandHelping className="h-4 w-4" /> Received
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <Modal open={!!target} onClose={() => !saving && setTarget(null)} title="Parcel received" size="sm">
        <div className="space-y-4 p-5 sm:p-7">
          <p className="text-slate-600">
            Who collected <b>{target?.itemName}</b> ({target?.refCode})?
          </p>
          <label className="block">
            <span className="label">Collected by</span>
            <input className="input" value={who} onChange={(e) => setWho(e.target.value)} maxLength={200} />
          </label>
          {error && <p role="alert" className="text-sm font-medium text-red-700">{error}</p>}
          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button type="button" className="btn" disabled={saving} onClick={() => setTarget(null)}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary" disabled={saving || !who.trim()} onClick={confirm}>
              {saving && <Loader2 className="h-5 w-5 animate-spin" />} Mark as received
            </button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
