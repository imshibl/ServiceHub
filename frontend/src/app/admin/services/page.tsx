"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";
import { Plus, X } from "lucide-react";
import { LoadingRegion, Shimmer } from "@/components/shimmer";
import { api } from "@/lib/api";
import type { PaginatedResponse, Service } from "@/lib/types";

export default function AdminServicesPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [price, setPrice] = useState("50");
  const [duration, setDuration] = useState("60");
  const services = useQuery({ queryKey: ["admin-services"], queryFn: () => api<PaginatedResponse<Service>>("/api/v1/services?active=false&page_size=100") });
  const deactivate = useMutation({
    mutationFn: (id: string) => api<Service>(`/api/v1/services/${id}`, { method: "DELETE" }),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ["admin-services"] });
      const previous = queryClient.getQueryData<PaginatedResponse<Service>>(["admin-services"]);
      queryClient.setQueryData<PaginatedResponse<Service>>(["admin-services"], (current) =>
        current && { ...current, items: current.items.map((service) => service.id === id ? { ...service, is_active: false } : service) },
      );
      return { previous };
    },
    onSuccess: () => toast.success("Service deactivated"),
    onError: (error, _id, context) => {
      if (context?.previous) queryClient.setQueryData(["admin-services"], context.previous);
      toast.error(error.message);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["admin-services"] }),
  });
  const create = useMutation({
    mutationFn: () => api<Service>("/api/v1/services", {
      method: "POST",
      body: JSON.stringify({ name, description, price, duration_minutes: Number(duration), is_active: true }),
    }),
    onSuccess: () => {
      toast.success("Service created");
      setShowForm(false);
      setName("");
      setDescription("");
      queryClient.invalidateQueries({ queryKey: ["admin-services"] });
    },
    onError: (error) => toast.error(error.message),
  });
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">Catalog</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Services</h1><p className="mt-2 text-sm text-slate-500">Manage the services available to your customers.</p></div><button onClick={() => setShowForm((value) => !value)} className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700">{showForm ? <X size={17} /> : <Plus size={17} />}{showForm ? "Close form" : "Add service"}</button></div>
      {showForm && (
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="mt-6 grid gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm md:grid-cols-2 sm:p-6">
          <label className="text-sm font-semibold text-slate-700">Name<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
          <label className="text-sm font-semibold text-slate-700">Price<input required type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
          <label className="text-sm font-semibold text-slate-700 md:col-span-2">Description<textarea required minLength={10} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
          <label className="text-sm font-semibold text-slate-700">Duration (minutes)<input required type="number" min="1" value={duration} onChange={(event) => setDuration(event.target.value)} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
          <button disabled={create.isPending} className="self-end rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-60">{create.isPending ? "Creating…" : "Create service"}</button>
        </form>
      )}
      {services.isPending && <LoadingRegion label="Loading services" className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="flex gap-6 bg-slate-50 p-5">{[1,2,3,4,5].map((n) => <Shimmer key={n} className="h-4 flex-1" />)}</div>{[1,2,3,4].map((n) => <div key={n} className="flex gap-6 border-t border-slate-100 px-5 py-5">{[1,2,3,4,5].map((cell) => <Shimmer key={cell} className="h-4 flex-1" />)}</div>)}</LoadingRegion>}
      {services.isError && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{services.error.message}</p>}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3.5">Service</th><th className="px-5 py-3.5">Price</th><th className="px-5 py-3.5">Duration</th><th className="px-5 py-3.5">Status</th><th className="px-5 py-3.5"></th></tr></thead>
          <tbody>{services.data?.items.map((service) => <tr key={service.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70"><td className="px-5 py-4 font-semibold text-slate-900">{service.name}</td><td className="px-5 py-4 text-slate-700">${Number(service.price).toFixed(2)}</td><td className="px-5 py-4 text-slate-600">{service.duration_minutes} min</td><td className="px-5 py-4"><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${service.is_active ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{service.is_active ? "Active" : "Inactive"}</span></td><td className="px-5 py-4 text-right">{service.is_active && <button onClick={() => deactivate.mutate(service.id)} disabled={deactivate.isPending} className="text-xs font-semibold text-red-600 hover:text-red-700 disabled:opacity-50">Deactivate</button>}</td></tr>)}</tbody>
        </table>
        {services.data?.items.length === 0 && <p className="p-10 text-center text-sm text-slate-500">No services in the catalog yet. Add your first service to get started.</p>}
      </div>
    </>
  );
}
