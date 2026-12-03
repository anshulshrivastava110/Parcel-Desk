"use client";

import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="grid h-8 w-8 place-items-center rounded-full text-slate-500 transition hover:bg-red-50 hover:text-red-600 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-slate-200 disabled:opacity-60"
      disabled={busy}
      title="Sign out"
      aria-label="Sign out"
      onClick={async () => {
        setBusy(true);
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        window.location.href = "/login";
      }}
    >
      {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />}
    </button>
  );
}
