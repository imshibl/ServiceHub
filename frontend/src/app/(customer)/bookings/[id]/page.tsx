"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import { toast } from "sonner";
import { Suspense } from "react";
import { LoadingRegion, Shimmer } from "@/components/shimmer";
import { StatusBadge } from "@/components/status";
import { api } from "@/lib/api";
import type { Booking, PaginatedResponse } from "@/lib/types";

function BookingDetailSkeleton() {
  return (
    <LoadingRegion label="Loading booking details" className="max-w-3xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
      <Shimmer className="h-4 w-28" /><Shimmer className="mt-3 h-8 w-2/3" />
      <div className="mt-8 grid gap-6 border-t border-slate-100 pt-6 sm:grid-cols-2">{[1,2,3,4].map((n) => <div key={n}><Shimmer className="h-3 w-16" /><Shimmer className="mt-2 h-5 w-28" /></div>)}</div>
    </LoadingRegion>
  );
}

function BookingDetailContent() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const booking = useQuery({ queryKey: ["booking", params.id], queryFn: () => api<Booking>(`/api/v1/bookings/${params.id}`) });
  const cancel = useMutation({
    mutationFn: () => api<Booking>(`/api/v1/bookings/${params.id}/cancel`, { method: "PATCH" }),
    onMutate: async () => {
      const listKeys = [["my-bookings"], ["my-bookings-page"]];
      await Promise.all([
        queryClient.cancelQueries({ queryKey: ["booking", params.id] }),
        ...listKeys.map((key) => queryClient.cancelQueries({ queryKey: key })),
      ]);
      const previous = queryClient.getQueryData<Booking>(["booking", params.id]);
      const previousLists = listKeys.map((key) => queryClient.getQueryData<PaginatedResponse<Booking>>(key));
      queryClient.setQueryData<Booking>(["booking", params.id], (current) =>
        current ? { ...current, status: "CANCELLED" } : current,
      );
      for (const listKey of listKeys) {
        queryClient.setQueryData<PaginatedResponse<Booking>>(listKey, (current) =>
          current && {
            ...current,
            items: current.items.map((item) => item.id === params.id ? { ...item, status: "CANCELLED" } : item),
          },
        );
      }
      return { previous, previousLists, listKeys };
    },
    onSuccess: () => {
      toast.success("Booking cancelled");
      queryClient.invalidateQueries({ queryKey: ["booking", params.id] });
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["my-bookings-page"] });
    },
    onError: (error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(["booking", params.id], context.previous);
      context?.listKeys.forEach((key, index) => {
        if (context.previousLists[index]) queryClient.setQueryData(key, context.previousLists[index]);
      });
      toast.error(error.message);
    },
  });
  if (booking.isPending) return <BookingDetailSkeleton />;
  if (booking.isError || !booking.data) return <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">Booking unavailable</p>;
  const data = booking.data;
  const canCancel = data.status === "PENDING" || data.status === "CONFIRMED";
  return (
    <>
      <button onClick={() => router.back()} className="text-sm font-medium text-slate-500 hover:text-slate-900">← Back</button>
      <section className="mt-4 max-w-3xl rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">Booking details</p><h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-950">{data.service.name}</h1></div><StatusBadge status={data.status} /></div>
        <dl className="mt-6 grid gap-5 border-t border-slate-100 pt-6 sm:grid-cols-2">
          <div><dt className="text-sm text-slate-500">Date</dt><dd className="mt-1 font-semibold text-slate-900">{data.booking_date}</dd></div>
          <div><dt className="text-sm text-slate-500">Time</dt><dd className="mt-1 font-semibold text-slate-900">{data.start_time.slice(0,5)}</dd></div>
          <div><dt className="text-sm text-slate-500">Duration</dt><dd className="mt-1 font-semibold text-slate-900">{data.service.duration_minutes} minutes</dd></div>
          <div><dt className="text-sm text-slate-500">Total</dt><dd className="mt-1 font-semibold text-slate-900">${Number(data.total_price).toFixed(2)}</dd></div>
        </dl>
        {data.customer_notes && <div className="mt-6 rounded-lg bg-slate-50 p-4"><p className="text-sm text-slate-500">Customer notes</p><p className="mt-1 text-sm">{data.customer_notes}</p></div>}
        {canCancel && <button onClick={() => cancel.mutate()} disabled={cancel.isPending} className="mt-6 rounded-xl border border-red-200 px-4 py-2.5 text-sm font-semibold text-red-700 transition hover:bg-red-50 disabled:opacity-60">{cancel.isPending ? "Cancelling…" : "Cancel booking"}</button>}
      </section>
    </>
  );
}

export default function BookingDetailPage() {
  return (
    <Suspense fallback={<BookingDetailSkeleton />}>
      <BookingDetailContent />
    </Suspense>
  );
}
