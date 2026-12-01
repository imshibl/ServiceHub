"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { CalendarDays, LayoutDashboard, LogOut, Settings, Users, Wrench } from "lucide-react";
import { api, clearToken } from "@/lib/api";
import type { User } from "@/lib/types";
import { useBookingStatusUpdates } from "@/hooks/use-booking-status-updates";
import { BookingUpdateDialog } from "@/components/booking-update-dialog";

export function AppLayout({ children, admin = false }: { children: ReactNode; admin?: boolean }) {
  const router = useRouter();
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

  async function logout() {
    try {
      await api<void>("/api/v1/auth/logout", { method: "POST" });
    } finally {
      clearToken();
      router.replace("/login");
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:grid lg:grid-cols-[240px_1fr]">
      {bookingUpdate && (
        <BookingUpdateDialog
          update={bookingUpdate}
          admin={admin}
          onDismiss={dismissBookingUpdate}
        />
      )}
      <aside className="border-b border-slate-200 bg-white px-4 py-4 lg:min-h-screen lg:border-b-0 lg:border-r lg:px-3 lg:py-6">
        <div className="mb-6 flex items-center gap-2 px-2 text-lg font-bold text-slate-950">
          <span className="grid size-9 place-items-center rounded-lg bg-blue-600 text-white"><Settings size={18} /></span>
          ServiceHub
        </div>
        <nav className="flex gap-2 overflow-x-auto lg:flex-col">
          {links.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-950">
              <Icon size={18} /> {label}
            </Link>
          ))}
        </nav>
        <button onClick={logout} className="mt-4 hidden items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-50 lg:flex lg:w-full">
          <LogOut size={18} /> Sign out
        </button>
      </aside>
      <main className="min-w-0">
        <header className="flex h-16 items-center justify-between border-b border-slate-200 bg-white px-5 lg:px-8">
          <p className="text-sm font-medium text-slate-500">{admin ? "Administration" : "Customer workspace"}</p>
          <div className="text-right">
            <p className="text-sm font-semibold text-slate-900">{user?.name ?? "Loading..."}</p>
            <p className="text-xs text-slate-500">{user?.email}</p>
          </div>
        </header>
        <div className="p-5 lg:p-8">{children}</div>
      </main>
    </div>
  );
}
