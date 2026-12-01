"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useState } from "react";
import { AppLayout } from "@/components/layout";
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
    onSuccess: () => { toast.success("Service updated"); queryClient.invalidateQueries({ queryKey: ["admin-services"] }); },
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
    <AppLayout admin>
      <div className="flex items-center justify-between"><h1 className="text-2xl font-bold">Services</h1><button onClick={() => setShowForm((value) => !value)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white">Add service</button></div>
      {showForm && (
        <form onSubmit={(event) => { event.preventDefault(); create.mutate(); }} className="mt-5 grid gap-3 rounded-xl border border-slate-200 bg-white p-5 md:grid-cols-2">
          <label className="text-sm font-medium">Name<input required value={name} onChange={(event) => setName(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <label className="text-sm font-medium">Price<input required type="number" min="0" step="0.01" value={price} onChange={(event) => setPrice(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <label className="text-sm font-medium md:col-span-2">Description<textarea required minLength={10} value={description} onChange={(event) => setDescription(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <label className="text-sm font-medium">Duration (minutes)<input required type="number" min="1" value={duration} onChange={(event) => setDuration(event.target.value)} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2" /></label>
          <button disabled={create.isPending} className="self-end rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white">{create.isPending ? "Creating..." : "Create service"}</button>
        </form>
      )}
      {services.isLoading && <p className="mt-6 text-sm text-slate-500">Loading services...</p>}
      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Service</th><th className="px-4 py-3">Price</th><th className="px-4 py-3">Duration</th><th className="px-4 py-3">Status</th><th className="px-4 py-3"></th></tr></thead>
          <tbody>{services.data?.items.map((service) => <tr key={service.id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-4 font-medium">{service.name}</td><td className="px-4 py-4">${Number(service.price).toFixed(2)}</td><td className="px-4 py-4">{service.duration_minutes} min</td><td className="px-4 py-4">{service.is_active ? "Active" : "Inactive"}</td><td className="px-4 py-4">{service.is_active && <button onClick={() => deactivate.mutate(service.id)} className="text-red-600">Deactivate</button>}</td></tr>)}</tbody>
        </table>
      </div>
    </AppLayout>
  );
}
