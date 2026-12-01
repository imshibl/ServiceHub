"use client";

import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout";
import { api } from "@/lib/api";

type Dashboard = Record<string, number>;

export default function AdminDashboard() {
  const result = useQuery({ queryKey: ["admin-dashboard"], queryFn: () => api<Dashboard>("/api/v1/admin/dashboard") });
  const cards = [
    ["Total bookings", result.data?.total],
    ["Active services", result.data?.active_services],
    ["Customers", result.data?.customers],
    ["Pending", result.data?.PENDING],
  ];
  return (
    <AppLayout admin>
      <h1 className="text-2xl font-bold">Dashboard</h1>
      {result.isError && <p className="mt-4 text-sm text-red-600">{result.error.message}</p>}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"><p className="text-sm text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold">{value ?? "—"}</p></div>
        ))}
      </div>
    </AppLayout>
  );
}
