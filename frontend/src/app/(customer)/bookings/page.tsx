"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { LoadingRegion, Shimmer } from "@/components/shimmer";
import { StatusBadge } from "@/components/status";
import { api } from "@/lib/api";
import type { Booking, PaginatedResponse } from "@/lib/types";

export default function BookingsPage() {
  const result = useQuery({
    queryKey: ["my-bookings-page"],
    queryFn: () => api<PaginatedResponse<Booking>>("/api/v1/bookings/me?page_size=100"),
  });
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">Your activity</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">My bookings</h1><p className="mt-2 text-sm text-slate-500">Review upcoming appointments and past services.</p></div><Link href="/services" className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">Book a service</Link></div>
      {result.isPending && <LoadingRegion label="Loading bookings" className="mt-6 space-y-3">{[1,2,3].map((n) => <div key={n} className="flex items-center justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"><div className="flex-1"><Shimmer className="h-4 w-2/5" /><Shimmer className="mt-2 h-3 w-1/4" /></div><Shimmer className="h-6 w-20 rounded-full" /></div>)}</LoadingRegion>}
      {result.isError && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{result.error.message}</p>}
      <div className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        {result.data?.items.map((booking) => (
          <Link key={booking.id} href={`/bookings/${booking.id}`} className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 p-5 transition last:border-0 hover:bg-slate-50/80 sm:px-6">
            <div><p className="font-semibold text-slate-900">{booking.service.name}</p><p className="mt-1 text-sm text-slate-500">{booking.booking_date} at {booking.start_time.slice(0,5)}</p></div>
            <div className="flex items-center gap-4"><StatusBadge status={booking.status} /><span className="font-semibold text-slate-900">${Number(booking.total_price).toFixed(2)}</span></div>
          </Link>
        ))}
        {result.data?.items.length === 0 && <p className="p-10 text-center text-sm text-slate-500">You have no bookings yet. Your next appointment will appear here.</p>}
      </div>
    </>
  );
}
