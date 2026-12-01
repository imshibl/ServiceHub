"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { AppLayout } from "@/components/layout";
import { StatusBadge } from "@/components/status";
import { api } from "@/lib/api";
import type { Booking, PaginatedResponse } from "@/lib/types";

export default function BookingsPage() {
  const result = useQuery({
    queryKey: ["my-bookings-page"],
    queryFn: () => api<PaginatedResponse<Booking>>("/api/v1/bookings/me?page_size=100"),
  });
  return (
    <AppLayout>
      <h1 className="text-2xl font-bold">My bookings</h1>
      {result.isLoading && <p className="mt-6 text-sm text-slate-500">Loading bookings...</p>}
      {result.isError && <p className="mt-6 text-sm text-red-600">{result.error.message}</p>}
      <div className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white">
        {result.data?.items.map((booking) => (
          <Link key={booking.id} href={`/bookings/${booking.id}`} className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-4 last:border-0 hover:bg-slate-50">
            <div><p className="font-semibold">{booking.service.name}</p><p className="mt-1 text-sm text-slate-500">{booking.booking_date} at {booking.start_time.slice(0,5)}</p></div>
            <div className="flex items-center gap-4"><StatusBadge status={booking.status} /><span className="font-semibold">${Number(booking.total_price).toFixed(2)}</span></div>
          </Link>
        ))}
        {result.data?.items.length === 0 && <p className="p-10 text-center text-sm text-slate-500">You have no bookings yet.</p>}
      </div>
    </AppLayout>
  );
}
