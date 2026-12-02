"use client";

import { useQuery } from "@tanstack/react-query";
import { Activity, CalendarDays, Users, Wrench } from "lucide-react";
import { Shimmer } from "@/components/shimmer";
import { api } from "@/lib/api";

type Dashboard = Record<string, number>;

export default function AdminDashboard() {
  const result = useQuery({ queryKey: ["admin-dashboard"], queryFn: () => api<Dashboard>("/api/v1/admin/dashboard") });
  const cards = [
    ["Total bookings", result.data?.total, CalendarDays, "bg-blue-50 text-blue-700"],
    ["Active services", result.data?.active_services, Wrench, "bg-violet-50 text-violet-700"],
    ["Customers", result.data?.customers, Users, "bg-emerald-50 text-emerald-700"],
    ["Pending", result.data?.PENDING, Activity, "bg-amber-50 text-amber-700"],
  ] as const;
  return (
    <>
      <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-slate-900 to-indigo-950 p-6 text-white shadow-xl shadow-slate-900/10 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-indigo-200">ServiceHub operations</p><h1 className="mt-2 text-3xl font-bold tracking-tight">Dashboard</h1><p className="mt-2 text-sm text-slate-300">A clear view of your service activity and customers.</p>
      </div>
      {result.isError && <p role="alert" className="mt-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{result.error.message}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value, Icon, colorClass]) => (
          <div key={String(label)} className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <div className={`grid size-10 place-items-center rounded-xl ${String(colorClass)}`}><Icon size={19} /></div>
            <p className="mt-5 text-sm font-medium text-slate-500">{label}</p>{result.isPending ? <Shimmer className="mt-2 h-9 w-20" /> : <p className="mt-1 text-3xl font-bold tracking-tight text-slate-950">{value ?? "—"}</p>}
          </div>
        ))}
      </div>
    </>
  );
}
