"use client";

import { useQuery } from "@tanstack/react-query";
import { CalendarDays, Wrench } from "lucide-react";
import Link from "next/link";
import { LoadingRegion, Shimmer } from "@/components/shimmer";
import { api } from "@/lib/api";
import type { PaginatedResponse, Booking } from "@/lib/types";

export default function CustomerDashboard() {
  const bookings = useQuery({
    queryKey: ["my-bookings"],
    queryFn: () => api<PaginatedResponse<Booking>>("/api/v1/bookings/me?page_size=5"),
  });
  return (
    <>
      <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-200">Your ServiceHub</p>
        <div className="mt-3 flex flex-wrap items-end justify-between gap-5">
          <div><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Welcome back</h1><p className="mt-2 max-w-xl text-sm leading-6 text-slate-300">Your services and bookings, all in one place. Pick up where you left off.</p></div>
          <Link href="/services" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-sm font-semibold text-slate-900 shadow-sm transition hover:bg-blue-50"><Wrench size={17} /> Browse services</Link>
        </div>
      </section>
      <div className="mt-6 grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(260px,0.6fr)]">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-6">
          <div className="flex items-center justify-between gap-3"><div><p className="text-sm font-semibold text-slate-500">Recent activity</p><h2 className="mt-1 text-xl font-bold tracking-tight text-slate-950">Your bookings</h2></div><Link href="/bookings" className="text-sm font-semibold text-blue-700 hover:text-blue-800">View all <span aria-hidden="true">→</span></Link></div>
          {bookings.isPending && <LoadingRegion label="Loading recent bookings" className="mt-5 space-y-3">{[1,2].map((n) => <div key={n} className="flex items-center justify-between rounded-xl border border-slate-100 p-4"><div className="flex-1"><Shimmer className="h-4 w-2/5" /><Shimmer className="mt-2 h-3 w-1/4" /></div><Shimmer className="h-6 w-24 rounded-full" /></div>)}</LoadingRegion>}
          {bookings.isError && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{bookings.error.message}</p>}
          {bookings.data?.items.length === 0 && <p className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-500">No bookings yet. Find a service to make your first booking.</p>}
          <div className="mt-4 space-y-2">
            {bookings.data?.items.map((booking) => (
              <Link key={booking.id} href={`/bookings/${booking.id}`} className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 p-4 transition hover:border-blue-100 hover:bg-blue-50/40">
                <div className="min-w-0"><p className="truncate font-semibold text-slate-900">{booking.service.name}</p><p className="mt-1 text-sm text-slate-500">{booking.booking_date}</p></div>
                <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">{booking.status.replace("_", " ")}</span>
              </Link>
            ))}
          </div>
        </section>
        <div className="space-y-5">
          <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm">
            <div className="grid size-11 place-items-center rounded-xl bg-blue-50 text-blue-700"><CalendarDays size={20} /></div>
            <p className="mt-5 text-sm font-medium text-slate-500">All-time bookings</p>
            {bookings.isPending ? <Shimmer className="mt-2 h-10 w-20" /> : <p className="mt-1 text-4xl font-bold tracking-tight text-slate-950">{bookings.data?.total ?? "—"}</p>}
            <p className="mt-2 text-sm text-slate-500">Your service history at a glance.</p>
          </div>
          <Link href="/services" className="group flex items-center justify-between rounded-2xl border border-blue-100 bg-blue-50/60 p-5 transition hover:bg-blue-50">
            <div><p className="font-semibold text-blue-950">Need something done?</p><p className="mt-1 text-sm text-blue-800/70">Explore services and book today.</p></div>
            <span className="grid size-9 place-items-center rounded-full bg-white text-blue-700 shadow-sm transition group-hover:translate-x-1" aria-hidden="true">→</span>
          </Link>
        </div>
      </div>
    </>
  );
}
