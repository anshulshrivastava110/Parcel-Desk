import { Camera, LayoutDashboard, Package, ShieldCheck } from "lucide-react";
import { LoginForm } from "./LoginForm";

const FEATURES = [
  { icon: Camera, title: "Snap & log in seconds", text: "Photo plus a short form. No more paper register." },
  { icon: LayoutDashboard, title: "Live dashboard", text: "See what arrived today and what's in store." },
  { icon: ShieldCheck, title: "Secure & accountable", text: "Every entry records who received it and when." },
];

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  // Only allow same-site relative redirects.
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;

  return (
    <main className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel (desktop) */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-brand-700 via-brand-800 to-brand-900 p-12 text-white lg:flex lg:flex-col">
        <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-16 h-96 w-96 rounded-full bg-brand-500/30 blur-3xl" />

        <div className="relative flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
            <Package className="h-6 w-6" />
          </span>
          <span className="text-xl font-bold tracking-tight">PMC Parcel Desk</span>
        </div>

        <div className="relative my-auto max-w-lg">
          <h1 className="text-5xl font-bold leading-[1.1] tracking-tight">Every parcel, accounted for.</h1>
          <p className="mt-5 text-xl leading-relaxed text-brand-100">
            One place for the concierge team to record deliveries, and for admins to see everything that&apos;s
            arrived for mockup rooms and projects.
          </p>
          <ul className="mt-10 space-y-6">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title} className="flex gap-4">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-white/10 ring-1 ring-white/20">
                  <Icon className="h-6 w-6" />
                </span>
                <span>
                  <span className="block text-lg font-semibold">{title}</span>
                  <span className="block text-brand-200">{text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-sm text-brand-200">© {new Date().getFullYear()} PMC · Internal use only</p>
      </section>

      {/* Sign-in */}
      <section className="flex items-center justify-center bg-gradient-to-b from-brand-50/70 to-[#f3f5fa] px-5 py-12 lg:bg-none lg:bg-white">
        <div className="w-full max-w-md">
          <div className="mb-10 flex flex-col items-center text-center lg:hidden">
            <span className="mb-4 grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-lg shadow-brand-500/30">
              <Package className="h-8 w-8" />
            </span>
            <span className="text-2xl font-bold tracking-tight text-slate-900">PMC Parcel Desk</span>
          </div>

          <h2 className="text-3xl font-bold tracking-tight text-slate-900">Welcome back</h2>
          <p className="mt-2 text-lg text-slate-500">Sign in with your work email to continue.</p>

          <div className="mt-8">
            <LoginForm next={safeNext} />
          </div>

          <p className="mt-10 text-center text-sm text-slate-400">
            Forgot your password? Ask your admin to reset it.
          </p>
        </div>
      </section>
    </main>
  );
}
