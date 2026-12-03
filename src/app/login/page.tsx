import { Info, Package } from "lucide-react";
import { DeliveryBackground } from "./DeliveryBackground";
import { LoginForm } from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  // Only allow same-site relative redirects.
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : undefined;

  return (
    <main className="grid h-dvh overflow-hidden lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
      {/* Brand panel (desktop) */}
      <section className="relative hidden overflow-hidden bg-brand-700 p-10 text-white short:p-8 lg:flex lg:flex-col xl:p-14 xl:short:p-8">
        {/* Soft glow + dot grid */}
        <div className="pointer-events-none absolute -right-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-brand-400/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-24 h-[28rem] w-[28rem] rounded-full bg-brand-900/60 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage: "radial-gradient(circle, white 1px, transparent 1px)",
            backgroundSize: "22px 22px",
            maskImage: "linear-gradient(to bottom, black, transparent 75%)",
            WebkitMaskImage: "linear-gradient(to bottom, black, transparent 75%)",
          }}
        />
        <div className="relative ml-6 mt-10 flex items-center gap-2.5 short:mt-0 xl:ml-8 xl:mt-12 xl:short:mt-0">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-white/15 ring-1 ring-white/25">
            <Package className="h-[1.1rem] w-[1.1rem]" strokeWidth={2.25} />
          </span>
          <span className="text-[1.05rem] font-bold tracking-tight">Parcel Desk</span>
        </div>

        {/* Delivery route: sits in the free space between logo and headline */}
        <div className="relative flex min-h-0 flex-1 items-center py-6" aria-hidden>
         <div className="relative h-full max-h-44 w-full">
          <svg viewBox="0 0 400 160" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <path
              d="M 24 132 C 140 132, 150 40, 250 40 S 340 28, 376 28"
              fill="none"
              stroke="white"
              strokeOpacity="0.28"
              strokeWidth="1.5"
              strokeDasharray="6 7"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {/* End points as HTML so they stay round when the SVG stretches */}
          <span className="absolute left-[6%] top-[82.5%] h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white/50" />
          <span className="absolute left-[94%] top-[17.5%] grid h-5 w-5 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white/15">
            <span className="h-2.5 w-2.5 rounded-full bg-white/80" />
          </span>
         </div>
        </div>

        <div className="relative max-w-md">
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight xl:text-5xl short:text-3xl xl:short:text-4xl">
            Every parcel,
            <br />
            <span className="text-brand-200">accounted for.</span>
          </h1>
          <p className="mt-5 max-w-xs text-base leading-relaxed text-brand-100/85">
            Log deliveries in seconds.
            <br />
            Track them all in one place.
          </p>
        </div>

        <div className="relative mt-12 short:mt-6 flex items-center justify-between border-t border-white/15 pt-5 text-xs font-medium uppercase tracking-wider text-brand-200/70">
          <span>© {new Date().getFullYear()} PMC</span>
          <span>Internal use only</span>
        </div>
      </section>

      {/* Sign-in */}
      <section className="relative flex min-h-0 items-center justify-center overflow-hidden bg-[#f5f6fb] px-5 py-6">
        {/* Soft brand glow + slow delivery-route animation */}
        <div className="pointer-events-none absolute -right-40 -top-40 h-[32rem] w-[32rem] rounded-full bg-brand-200/50 blur-3xl" />
        <DeliveryBackground />

        <div className="relative w-full max-w-[26rem]">
          <div className="mb-6 flex items-center justify-center gap-2.5 short:mb-4 tiny:hidden lg:hidden">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-600 text-white shadow-md shadow-brand-600/30">
              <Package className="h-5 w-5" strokeWidth={2.25} />
            </span>
            <span className="text-xl font-bold tracking-tight text-slate-900">Parcel Desk</span>
          </div>

          <div className="rounded-3xl bg-white p-8 shadow-[0_1px_2px_rgba(15,23,42,0.04),0_20px_50px_-20px_rgba(67,56,202,0.25)] ring-1 ring-slate-200/70 short:p-6 sm:p-9 sm:short:p-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-100 short:hidden">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Team sign in
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight text-slate-900 short:mt-0 sm:text-[1.75rem]">
              Welcome back
            </h2>
            <p className="mt-1 text-slate-500">Sign in with your work email.</p>

            <div className="mt-7 short:mt-4">
              <LoginForm next={safeNext} />
            </div>

            <p className="mt-6 flex items-center justify-center gap-1.5 border-t border-slate-100 pt-5 text-sm text-slate-400 short:mt-4 short:pt-3">
              <Info className="h-4 w-4" />
              Forgot password? Ask your admin to reset it.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
