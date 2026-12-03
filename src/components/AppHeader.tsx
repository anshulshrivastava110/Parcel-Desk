import Link from "next/link";
import { Package } from "lucide-react";
import { AccountMenu } from "./AccountMenu";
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
      <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-lg">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:gap-8 lg:px-8">
          <Link href="/" className="flex shrink-0 items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-600 text-white shadow-sm shadow-brand-600/30">
              <Package className="h-[1.1rem] w-[1.1rem]" strokeWidth={2.25} />
            </span>
            <span className="text-[1.05rem] font-bold tracking-tight text-slate-900">
              Parcel Desk
            </span>
          </Link>

          <NavLinks items={nav} />

          <div className="ml-auto flex items-center gap-1 rounded-full border border-slate-200 bg-white p-1 shadow-sm">
            <AccountMenu name={name} roleLabel={roleLabel} initials={initials} />
            <LogoutButton />
          </div>
        </div>
      </header>
      <MobileTabBar items={nav} />
    </>
  );
}
