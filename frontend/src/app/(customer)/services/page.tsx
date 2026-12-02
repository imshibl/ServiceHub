"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { LoadingRegion, Shimmer } from "@/components/shimmer";
import { api } from "@/lib/api";
import type { PaginatedResponse, Service } from "@/lib/types";

export default function ServicesPage() {
  const [search, setSearch] = useState("");
  const [deferredSearch, setDeferredSearch] = useState(search);
  useEffect(() => {
    const timer = setTimeout(() => setDeferredSearch(search), 250);
    return () => clearTimeout(timer);
  }, [search]);
  const services = useQuery({
    queryKey: ["services", deferredSearch],
    queryFn: () => api<PaginatedResponse<Service>>(`/api/v1/services?active=true&search=${encodeURIComponent(deferredSearch)}&sort=name&page_size=100`),
  });
  return (
    <>
      <div className="flex flex-col gap-5 rounded-3xl bg-gradient-to-br from-blue-700 via-blue-600 to-indigo-600 p-6 text-white shadow-lg shadow-blue-900/10 sm:flex-row sm:items-end sm:justify-between sm:p-8">
        <div><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-100">Made for you</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Explore services</h1><p className="mt-2 max-w-lg text-sm leading-6 text-blue-100">Find trusted services, compare the details, and book a time that works for you.</p></div>
        <div className="relative w-full sm:max-w-xs"><Search className="absolute left-3 top-3 text-slate-400" size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search services" aria-label="Search services" className="w-full rounded-xl border border-white/30 bg-white py-3 pl-10 pr-3 text-sm text-slate-900 shadow-sm outline-none transition focus:ring-4 focus:ring-white/20" /></div>
      </div>
      {services.isPending && (
        <LoadingRegion label="Loading services" className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {[1,2,3].map((n) => (
            <div key={n} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between"><Shimmer className="size-11 rounded-xl" /><Shimmer className="h-6 w-20 rounded-full" /></div>
              <Shimmer className="mt-5 h-5 w-3/5" /><Shimmer className="mt-3 h-4 w-full" /><Shimmer className="mt-2 h-4 w-4/5" />
              <div className="mt-5 flex justify-between border-t border-slate-100 pt-4"><Shimmer className="h-4 w-16" /><Shimmer className="h-5 w-20" /></div>
            </div>
          ))}
        </LoadingRegion>
      )}
      {services.isError && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{services.error.message}</p>}
      <div className="mt-7 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
        {services.data?.items.map((service) => (
          <Link key={service.id} href={`/services/${service.id}`} className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-900/[0.02] transition duration-200 hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-lg hover:shadow-blue-900/[0.06]">
            <div className="flex items-start justify-between"><div className="grid size-11 place-items-center rounded-xl bg-blue-50 text-sm font-bold text-blue-700 transition group-hover:bg-blue-600 group-hover:text-white">SH</div><span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">Available</span></div>
            <h2 className="mt-5 text-lg font-semibold tracking-tight text-slate-950">{service.name}</h2>
            <p className="mt-2 min-h-10 line-clamp-2 text-sm leading-6 text-slate-500">{service.description}</p>
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="text-sm text-slate-500">{service.duration_minutes} min</span><span className="font-bold text-slate-950">${Number(service.price).toFixed(2)}</span></div>
          </Link>
        ))}
      </div>
      {services.data?.items.length === 0 && <div className="mt-8 rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">No services match your search.</div>}
    </>
  );
}
