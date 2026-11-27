"use client";

import { ClipboardList } from "lucide-react";
import { formatTime } from "@/lib/dates";

type Item = { id: string; refCode: string; itemName: string; recipient: string; sender: string; receivedAt: string };

export function TodayList({ items }: { items: Item[] }) {
  return (
    <section className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Logged by you today</h2>
          <p className="text-sm text-slate-500">Your entries since midnight</p>
        </div>
        <span className="grid h-10 min-w-10 place-items-center rounded-full bg-brand-600 px-3 text-base font-bold text-white">
          {items.length}
        </span>
      </div>
      {items.length === 0 ? (
        <div className="flex flex-col items-center px-6 py-12 text-center">
          <span className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
            <ClipboardList className="h-7 w-7" />
          </span>
          <p className="font-semibold text-slate-700">Nothing logged yet today</p>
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
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
