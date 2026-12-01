"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import Link from "next/link";
import { Search } from "lucide-react";
import { AppLayout } from "@/components/layout";
import { api } from "@/lib/api";
import type { PaginatedResponse, Service } from "@/lib/types";

export default function ServicesPage() {
  const [search, setSearch] = useState("");
  const services = useQuery({
    queryKey: ["services", search],
    queryFn: () => api<PaginatedResponse<Service>>(`/api/v1/services?active=true&search=${encodeURIComponent(search)}&sort=name&page_size=100`),
  });
  return (
    <AppLayout>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="text-2xl font-bold">Services</h1><p className="mt-1 text-sm text-slate-500">Find the right service for your needs</p></div>
        <div className="relative w-full sm:w-72"><Search className="absolute left-3 top-2.5 text-slate-400" size={18} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search services" className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-10 pr-3 text-sm outline-none focus:border-blue-500" /></div>
      </div>
      {services.isLoading && <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{[1,2,3].map((n) => <div key={n} className="h-44 animate-pulse rounded-xl bg-slate-200" />)}</div>}
      {services.isError && <p className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">{services.error.message}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {services.data?.items.map((service) => (
          <Link key={service.id} href={`/services/${service.id}`} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-blue-300">
            <div className="grid size-10 place-items-center rounded-lg bg-blue-50 text-sm font-bold text-blue-700">SH</div>
            <h2 className="mt-4 font-semibold text-slate-950">{service.name}</h2>
            <p className="mt-2 line-clamp-2 text-sm text-slate-500">{service.description}</p>
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4"><span className="text-sm text-slate-500">{service.duration_minutes} min</span><span className="font-bold text-slate-950">${Number(service.price).toFixed(2)}</span></div>
          </Link>
        ))}
      </div>
      {services.data?.items.length === 0 && <div className="mt-8 rounded-xl border border-dashed border-slate-300 p-10 text-center text-sm text-slate-500">No services match your search.</div>}
    </AppLayout>
  );
}
