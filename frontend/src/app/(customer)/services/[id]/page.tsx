"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Suspense } from "react";
import { toast } from "sonner";
import { api } from "@/lib/api";
import type { Booking, PaginatedResponse, Service } from "@/lib/types";

const schema = z.object({
  booking_date: z.string().min(1),
  start_time: z.string().min(1),
  customer_notes: z.string().max(2000).optional(),
});

function ServiceDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const service = useQuery({ queryKey: ["service", params.id], queryFn: () => api<Service>(`/api/v1/services/${params.id}`) });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const booking = useMutation({
    mutationFn: (values: z.infer<typeof schema>) => api<Booking>("/api/v1/bookings", { method: "POST", body: JSON.stringify({ ...values, service_id: params.id }) }),
    onSuccess: (created) => {
      queryClient.setQueryData(["booking", created.id], created);
      for (const queryKey of [["my-bookings"], ["my-bookings-page"]]) {
        queryClient.setQueryData<PaginatedResponse<Booking>>(queryKey, (current) =>
          current && {
            ...current,
            total: current.total + 1,
            items: [created, ...current.items].slice(0, current.page_size),
          },
        );
      }
      toast.success("Booking created");
      router.push(`/bookings/${created.id}`);
    },
    onError: (error) => toast.error(error.message),
  });
  if (service.isPending) return <div className="grid gap-6 lg:grid-cols-[1fr_380px]"><div className="h-80 animate-pulse rounded-2xl bg-white" /><div className="h-96 animate-pulse rounded-2xl bg-white" /></div>;
  if (service.isError || !service.data) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Service unavailable</p>;
  return (
    <>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          <div className="bg-gradient-to-br from-blue-700 to-indigo-600 p-6 text-white sm:p-8"><p className="text-xs font-semibold uppercase tracking-[0.16em] text-blue-100">Service details</p><h1 className="mt-3 text-3xl font-bold tracking-tight">{service.data.name}</h1><p className="mt-2 text-sm text-blue-100">A simple way to get the help you need.</p></div>
          <div className="p-6 sm:p-8"><p className="leading-7 text-slate-600">{service.data.description}</p>
            <div className="mt-7 grid gap-3 border-t border-slate-100 pt-6 sm:grid-cols-2"><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Duration</p><p className="mt-1 text-lg font-bold text-slate-950">{service.data.duration_minutes} min</p></div><div className="rounded-xl bg-slate-50 p-4"><p className="text-xs font-medium uppercase tracking-wide text-slate-500">Price</p><p className="mt-1 text-lg font-bold text-slate-950">${Number(service.data.price).toFixed(2)}</p></div></div>
          </div>
        </section>
        <form onSubmit={form.handleSubmit((values) => booking.mutate(values))} className="h-fit rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
          <h2 className="text-lg font-bold tracking-tight text-slate-950">Book this service</h2><p className="mt-1 text-sm text-slate-500">Choose a date and time that works for you.</p>
          <label className="mt-5 block text-sm font-semibold text-slate-700">Date<input {...form.register("booking_date")} type="date" className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
          <label className="mt-4 block text-sm font-semibold text-slate-700">Time<input {...form.register("start_time")} type="time" className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
          <label className="mt-4 block text-sm font-semibold text-slate-700">Notes <span className="font-normal text-slate-400">(optional)</span><textarea {...form.register("customer_notes")} rows={4} className="mt-2 w-full rounded-xl border border-slate-300 px-3 py-2.5 font-normal outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10" /></label>
          <button disabled={booking.isPending} className="mt-5 w-full rounded-xl bg-blue-600 py-3 font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:opacity-60">{booking.isPending ? "Confirming…" : "Confirm booking"}</button>
        </form>
      </div>
    </>
  );
}

export default function ServiceDetailPage() {
  return (
    <Suspense fallback={<div className="grid gap-6 lg:grid-cols-[1fr_380px]"><div className="h-80 animate-pulse rounded-2xl bg-white" /><div className="h-96 animate-pulse rounded-2xl bg-white" /></div>}>
      <ServiceDetailContent />
    </Suspense>
  );
}
