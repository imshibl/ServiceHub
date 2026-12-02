import type { ReactNode } from "react";
import { CheckCircle2, Sparkles } from "lucide-react";

export function AuthShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-[1.05fr_0.95fr]">
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 p-12 text-white lg:flex">
        <div className="absolute -right-32 -top-32 size-96 rounded-full border border-white/10" />
        <div className="absolute -bottom-48 -left-32 size-[32rem] rounded-full border border-white/10" />
        <div className="relative flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-xl bg-white/10 ring-1 ring-white/15"><Sparkles size={20} /></span>
          <span className="text-lg font-bold tracking-tight">ServiceHub</span>
        </div>
        <div className="relative max-w-lg py-16">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-blue-200">Your services, simplified</p>
          <h2 className="mt-5 text-4xl font-bold leading-tight tracking-tight xl:text-5xl">Great service starts with a better connection.</h2>
          <p className="mt-5 max-w-md leading-7 text-blue-100/80">Discover trusted services, book on your schedule, and follow every update from one calm, simple workspace.</p>
          <ul className="mt-8 space-y-3 text-sm text-blue-50/90">
            {["Book services in a few simple steps", "Keep your appointments organized", "Stay in the loop with live updates"].map((item) => (
              <li key={item} className="flex items-center gap-3"><CheckCircle2 size={17} className="text-cyan-300" />{item}</li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-blue-200/60">A smoother way to manage everyday services.</p>
      </aside>
      <section className="flex min-h-screen items-center justify-center bg-slate-50/70 px-5 py-10 sm:px-8 lg:px-12">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2 text-sm font-bold text-slate-950 lg:hidden"><span className="grid size-9 place-items-center rounded-xl bg-blue-600 text-white"><Sparkles size={17} /></span>ServiceHub</div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-700">ServiceHub account</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">{title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
          <div className="mt-7 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-xl shadow-slate-900/[0.04] sm:p-8">
            {children}
          </div>
          <p className="mt-6 text-center text-xs text-slate-400">Secure access to your ServiceHub workspace</p>
        </div>
      </section>
    </main>
  );
}
