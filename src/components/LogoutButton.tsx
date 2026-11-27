"use client";

import { useState } from "react";
import { Loader2, LogOut } from "lucide-react";

export function LogoutButton() {
  const [busy, setBusy] = useState(false);
  return (
    <button
      className="btn btn-ghost px-3"
      disabled={busy}
      title="Sign out"
      onClick={async () => {
        setBusy(true);
        await fetch("/api/auth/logout", { method: "POST" }).catch(() => {});
        window.location.href = "/login";
      }}
    >
      {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <LogOut className="h-5 w-5" />}
      <span className="hidden lg:inline">Sign out</span>
    </button>
  );
}
