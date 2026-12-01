"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Suspense } from "react";
import { toast } from "sonner";
import { AppLayout } from "@/components/layout";
import { api } from "@/lib/api";
import type { Booking, Service } from "@/lib/types";

const schema = z.object({
  booking_date: z.string().min(1),
  start_time: z.string().min(1),
  customer_notes: z.string().max(2000).optional(),
});

function ServiceDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const service = useQuery({ queryKey: ["service", params.id], queryFn: () => api<Service>(`/api/v1/services/${params.id}`) });
  const form = useForm<z.infer<typeof schema>>({ resolver: zodResolver(schema) });
  const booking = useMutation({
    mutationFn: (values: z.infer<typeof schema>) => api<Booking>("/api/v1/bookings", { method: "POST", body: JSON.stringify({ ...values, service_id: params.id }) }),
    onSuccess: (created) => { toast.success("Booking created"); router.push(`/bookings/${created.id}`); },
    onError: (error) => toast.error(error.message),
  });
  if (service.isLoading) return <AppLayout><p>Loading service...</p></AppLayout>;
  if (service.isError || !service.data) return <AppLayout><p className="text-red-600">Service unavailable</p></AppLayout>;
  return (
    <AppLayout>
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <section className="rounded-xl border border-slate-200 bg-white p-6">
          <p className="text-sm font-semibold text-blue-600">Professional service</p>
          <h1 className="mt-2 text-3xl font-bold">{service.data.name}</h1>
          <p className="mt-4 leading-7 text-slate-600">{service.data.description}</p>
          <div className="mt-6 flex gap-8 border-t border-slate-100 pt-5"><div><p className="text-xs text-slate-500">Duration</p><p className="mt-1 font-semibold">{service.data.duration_minutes} min</p></div><div><p className="text-xs text-slate-500">Price</p><p className="mt-1 font-semibold">${Number(service.data.price).toFixed(2)}</p></div></div>
        </section>
        <form onSubmit={form.handleSubmit((values) => booking.mutate(values))} className="h-fit rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="font-semibold">Book this service</h2>
          <label className="mt-5 block text-sm font-medium">Date<input {...form.register("booking_date")} type="date" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
          <label className="mt-4 block text-sm font-medium">Time<input {...form.register("start_time")} type="time" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
          <label className="mt-4 block text-sm font-medium">Notes<textarea {...form.register("customer_notes")} rows={4} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2.5" /></label>
          <button disabled={booking.isPending} className="mt-5 w-full rounded-lg bg-blue-600 py-2.5 font-semibold text-white">{booking.isPending ? "Booking..." : "Confirm booking"}</button>
        </form>
      </div>
    </AppLayout>
  );
}

export default function ServiceDetailPage() {
  return (
    <Suspense fallback={<AppLayout><p>Loading service...</p></AppLayout>}>
      <ServiceDetailContent />
    </Suspense>
  );
}
