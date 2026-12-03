"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, PackagePlus, Users, type LucideIcon } from "lucide-react";

export type NavIcon = "dashboard" | "add" | "team";
export type NavItem = { href: string; label: string; icon: NavIcon };

const ICONS: Record<NavIcon, LucideIcon> = {
  dashboard: LayoutDashboard,
  add: PackagePlus,
  team: Users,
};

/** Desktop navigation inside the header. */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  if (items.length === 0) return null;
  return (
    <nav className="hidden items-center gap-0.5 rounded-full bg-slate-100/80 p-1 md:flex">
      {items.map((item) => {
        const Icon = ICONS[item.icon];
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm font-semibold transition ${
              active ? "bg-white text-brand-700 shadow-sm ring-1 ring-slate-200/70" : "text-slate-500 hover:text-slate-900"
            }`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** Mobile bottom tab bar, like a native app. */
export function MobileTabBar({ items }: { items: NavItem[] }) {
  const pathname = usePathname();
  if (items.length === 0) return null;
  return (
    <>
      <nav className="mobile-tabbar fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden">
        <div className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${items.length}, 1fr)` }}>
          {items.map((item) => {
            const Icon = ICONS[item.icon];
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center gap-1 py-2.5 text-xs font-semibold transition ${
                  active ? "text-brand-600" : "text-slate-500"
                }`}
              >
                <span className={`grid h-8 w-14 place-items-center rounded-full transition ${active ? "bg-brand-50" : ""}`}>
                  <Icon className="h-5 w-5" />
                </span>
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
      {/* Bottom spacing for the tab bar lives in globals.css (body padding), since this renders above the page content. */}
    </>
  );
}
