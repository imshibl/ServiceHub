"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Wrench } from "lucide-react";
import Link from "next/link";
import { AppLayout } from "@/components/layout";
import { api } from "@/lib/api";
import type { PaginatedResponse, Booking } from "@/lib/types";

export default function CustomerDashboard() {
  const bookings = useQuery({
    queryKey: ["my-bookings"],
    queryFn: () => api<PaginatedResponse<Booking>>("/api/v1/bookings/me?page_size=5"),
  });
  return (
    <AppLayout>
      <h1 className="text-2xl font-bold text-slate-950">Dashboard</h1>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Link href="/services" className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-200">
          <Wrench className="text-blue-600" /><p className="mt-3 text-sm text-slate-500">Browse</p><p className="text-xl font-bold">Available services</p>
        </Link>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <CalendarDays className="text-blue-600" /><p className="mt-3 text-sm text-slate-500">Your bookings</p><p className="text-xl font-bold">{bookings.data?.total ?? "—"}</p>
        </div>
      </div>
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-900">Recent bookings</h2>
        {bookings.isLoading && <p className="mt-4 text-sm text-slate-500">Loading bookings...</p>}
        {bookings.data?.items.length === 0 && <p className="mt-4 text-sm text-slate-500">No bookings yet.</p>}
        {bookings.data?.items.map((booking) => (
          <Link key={booking.id} href={`/bookings/${booking.id}`} className="mt-3 flex items-center justify-between rounded-lg border border-slate-100 p-3">
            <div><p className="font-medium">{booking.service.name}</p><p className="text-sm text-slate-500">{booking.booking_date}</p></div>
            <span className="text-sm font-medium text-slate-600">{booking.status}</span>
          </Link>
        ))}
      </section>
    </AppLayout>
  );
}
