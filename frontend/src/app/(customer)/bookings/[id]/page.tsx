"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Suspense } from "react";
import { AppLayout } from "@/components/layout";
import { StatusBadge } from "@/components/status";
import { api } from "@/lib/api";
import type { Booking } from "@/lib/types";

function BookingDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const booking = useQuery({ queryKey: ["booking", params.id], queryFn: () => api<Booking>(`/api/v1/bookings/${params.id}`) });
  const cancel = useMutation({
    mutationFn: () => api<Booking>(`/api/v1/bookings/${params.id}/cancel`, { method: "PATCH" }),
    onSuccess: () => {
      toast.success("Booking cancelled");
      queryClient.invalidateQueries({ queryKey: ["booking", params.id] });
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
    },
    onError: (error) => toast.error(error.message),
  });
  if (booking.isLoading) return <AppLayout><p>Loading booking...</p></AppLayout>;
  if (booking.isError || !booking.data) return <AppLayout><p className="text-red-600">Booking unavailable</p></AppLayout>;
  const data = booking.data;
  const canCancel = data.status === "PENDING" || data.status === "CONFIRMED";
  return (
    <AppLayout>
      <button onClick={() => router.back()} className="text-sm font-medium text-slate-500 hover:text-slate-900">← Back</button>
      <section className="mt-4 max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-sm text-slate-500">Booking</p><h1 className="mt-1 text-2xl font-bold">{data.service.name}</h1></div><StatusBadge status={data.status} /></div>
        <dl className="mt-6 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div><dt className="text-sm text-slate-500">Date</dt><dd className="mt-1 font-semibold">{data.booking_date}</dd></div>
          <div><dt className="text-sm text-slate-500">Time</dt><dd className="mt-1 font-semibold">{data.start_time.slice(0,5)}</dd></div>
          <div><dt className="text-sm text-slate-500">Duration</dt><dd className="mt-1 font-semibold">{data.service.duration_minutes} minutes</dd></div>
          <div><dt className="text-sm text-slate-500">Total</dt><dd className="mt-1 font-semibold">${Number(data.total_price).toFixed(2)}</dd></div>
        </dl>
        {data.customer_notes && <div className="mt-6 rounded-lg bg-slate-50 p-4"><p className="text-sm text-slate-500">Customer notes</p><p className="mt-1 text-sm">{data.customer_notes}</p></div>}
        {canCancel && <button onClick={() => cancel.mutate()} disabled={cancel.isPending} className="mt-6 rounded-lg border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 hover:bg-red-50">{cancel.isPending ? "Cancelling..." : "Cancel booking"}</button>}
      </section>
    </AppLayout>
  );
}

export default function BookingDetailPage() {
  return (
    <Suspense fallback={<AppLayout><p>Loading booking...</p></AppLayout>}>
      <BookingDetailContent />
    </Suspense>
  );
}
