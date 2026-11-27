import Link from "next/link";
import { Package } from "lucide-react";
import { LogoutButton } from "./LogoutButton";
import { MobileTabBar, NavLinks, type NavItem } from "./NavLinks";

export function AppHeader({ name, roleLabel, nav = [] }: { name: string; roleLabel: string; nav?: NavItem[] }) {
  const initials = name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-6 px-4 sm:h-[4.5rem] sm:px-6 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-md shadow-brand-500/30">
              <Package className="h-5 w-5" />
            </span>
            <span className="leading-tight">
              <span className="block text-lg font-bold tracking-tight text-slate-900">PMC Parcel Desk</span>
              <span className="hidden text-xs font-medium uppercase tracking-wider text-slate-400 sm:block">
                Concierge &amp; Admin
              </span>
            </span>
          </Link>

          <NavLinks items={nav} />

          <div className="ml-auto flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-3 rounded-xl py-1 pl-1 pr-3 sm:flex">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-brand-50 text-sm font-bold text-brand-700 ring-1 ring-brand-100">
                {initials}
              </span>
              <span className="leading-tight">
                <span className="block text-[0.95rem] font-semibold text-slate-900">{name}</span>
                <span className="block text-sm text-slate-500">{roleLabel}</span>
              </span>
            </div>
            <span className="h-8 w-px bg-slate-200 max-sm:hidden" />
            <LogoutButton />
          </div>
        </div>
      </header>
      <MobileTabBar items={nav} />
    </>
  );
}
