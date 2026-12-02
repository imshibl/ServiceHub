"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Suspense, useEffect, useState, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { CalendarDays, LayoutDashboard, LogOut, Sparkles, Users, Wrench } from "lucide-react";
import { api, clearToken } from "@/lib/api";
import { Shimmer } from "@/components/shimmer";
import type { User } from "@/lib/types";
import { useBookingStatusUpdates } from "@/hooks/use-booking-status-updates";
import { BookingUpdateDialog } from "@/components/booking-update-dialog";

type NavigationItem = {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
};

function WorkspaceNavigation({ links }: { links: NavigationItem[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main navigation" className="mt-4 flex gap-2 overflow-x-auto lg:mt-0 lg:flex-col">
      {links.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active ? "bg-blue-50 text-blue-700" : "text-slate-600 hover:bg-slate-50 hover:text-slate-950"}`}>
            <Icon size={18} strokeWidth={active ? 2.4 : 1.9} /> {label}
          </Link>
        );
      })}
    </nav>
  );
}

function WorkspaceSectionTitle({ admin, links }: { admin: boolean; links: NavigationItem[] }) {
  const pathname = usePathname();
  const sectionName = links.find(({ href }) => pathname === href || pathname.startsWith(`${href}/`))?.label;
  return <p className="mt-0.5 text-sm font-semibold text-slate-800">{sectionName ?? (admin ? "Overview" : "Welcome")}</p>;
}

export function AppLayout({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [user, setUser] = useState<User | null>(null);

  useEffect(() => {
    api<User>("/api/v1/auth/me").then(setUser).catch(() => {
      clearToken();
      router.replace("/login");
    });
  }, [router]);
  const [bookingUpdate, dismissBookingUpdate] = useBookingStatusUpdates(user !== null);

  const customerLinks = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/services", label: "Services", icon: Wrench },
    { href: "/bookings", label: "My bookings", icon: CalendarDays },
  ];
  const adminLinks = [
    { href: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard },
    { href: "/admin/services", label: "Services", icon: Wrench },
    { href: "/admin/bookings", label: "Bookings", icon: CalendarDays },
    { href: "/admin/users", label: "Customers", icon: Users },
  ];
  const links = admin ? adminLinks : customerLinks;
  const initials = user?.name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  async function logout() {
    try {
      await api<void>("/api/v1/auth/logout", { method: "POST" });
    } finally {
      clearToken();
      queryClient.clear();
      router.replace("/login");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50/80 lg:grid lg:grid-cols-[248px_minmax(0,1fr)]">
      {!admin && bookingUpdate && (
        <BookingUpdateDialog
          update={bookingUpdate}
          onDismiss={dismissBookingUpdate}
        />
      )}
      <aside className="border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur lg:sticky lg:top-0 lg:h-screen lg:border-b-0 lg:border-r lg:px-5 lg:py-7">
        <Link href={admin ? "/admin/dashboard" : "/dashboard"} className="flex items-center gap-3 px-2">
          <span className="grid size-10 place-items-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20">
            <Sparkles size={19} />
          </span>
          <span>
            <span className="block text-base font-bold tracking-tight text-slate-950">ServiceHub</span>
            <span className="block text-xs text-slate-500">{admin ? "Admin workspace" : "Your service hub"}</span>
          </span>
        </Link>
        <p className="mb-2 mt-9 hidden px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 lg:block">Workspace</p>
        <Suspense fallback={<nav aria-label="Main navigation" className="mt-4 h-10 lg:mt-0" />}>
          <WorkspaceNavigation links={links} />
        </Suspense>
        <div className="mt-8 hidden rounded-2xl bg-slate-50 p-4 lg:block">
          <p className="text-sm font-semibold text-slate-800">Need a hand?</p>
          <p className="mt-1 text-xs leading-5 text-slate-500">Explore services and keep your bookings organized in one place.</p>
          {!admin && <Link href="/services" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800">Browse services <span aria-hidden="true">→</span></Link>}
        </div>
      </aside>
      <main className="min-w-0">
        <header className="sticky top-0 z-10 flex min-h-16 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur-md sm:px-6 lg:px-10">
          <div>
            <p className="text-xs font-medium text-slate-400">{admin ? "ADMINISTRATION" : "CUSTOMER WORKSPACE"}</p>
            <Suspense fallback={<p className="mt-0.5 h-5 text-sm font-semibold text-slate-800">{admin ? "Overview" : "Welcome"}</p>}>
              <WorkspaceSectionTitle admin={admin} links={links} />
            </Suspense>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              {user ? <><p className="text-sm font-semibold text-slate-900">{user.name}</p><p className="text-xs text-slate-500">{user.email}</p></> : <><Shimmer className="ml-auto h-4 w-28" /><Shimmer className="ml-auto mt-1.5 h-3 w-40" /></>}
            </div>
            <div className="grid size-9 place-items-center rounded-full bg-blue-100 text-xs font-bold text-blue-700" aria-label={user ? `Signed in as ${user.name}` : "Loading account"}>
              {initials ?? "••"}
            </div>
            <button onClick={logout} aria-label="Sign out" className="grid size-9 place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900">
              <LogOut size={18} />
            </button>
          </div>
        </header>
        <div className="mx-auto w-full max-w-[1440px] p-4 sm:p-6 lg:p-10">{children}</div>
      </main>
    </div>
  );
}
