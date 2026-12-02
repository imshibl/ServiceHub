"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LoadingRegion, Shimmer } from "@/components/shimmer";
import { StatusBadge } from "@/components/status";
import { api } from "@/lib/api";
import type { Booking, BookingStatus, PaginatedResponse } from "@/lib/types";

export default function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const bookings = useQuery({ queryKey: ["admin-bookings"], queryFn: () => api<PaginatedResponse<Booking>>("/api/v1/admin/bookings?page_size=100") });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) => api<Booking>(`/api/v1/admin/bookings/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onMutate: async ({ id, status }) => {
      await queryClient.cancelQueries({ queryKey: ["admin-bookings"] });
      const previous = queryClient.getQueryData<PaginatedResponse<Booking>>(["admin-bookings"]);
      queryClient.setQueryData<PaginatedResponse<Booking>>(["admin-bookings"], (current) =>
        current && { ...current, items: current.items.map((booking) => booking.id === id ? { ...booking, status } : booking) },
      );
      return { previous };
    },
    onSuccess: () => toast.success("Booking status updated"),
    onError: (error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(["admin-bookings"], context.previous);
      toast.error(error.message);
    },
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
      void queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
    },
  });
  return (
    <>
      <div><p className="text-xs font-semibold uppercase tracking-[0.14em] text-blue-700">Service activity</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Bookings</h1><p className="mt-2 text-sm text-slate-500">Review customer appointments and update their status.</p></div>
      {bookings.isError && <p role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{bookings.error.message}</p>}
      {bookings.isPending && <LoadingRegion label="Loading bookings" className="mt-6 overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"><div className="flex gap-6 bg-slate-50 p-5">{[1,2,3,4].map((n) => <Shimmer key={n} className="h-4 flex-1" />)}</div>{[1,2,3,4].map((n) => <div key={n} className="flex gap-6 border-t border-slate-100 px-5 py-5">{[1,2,3,4].map((cell) => <Shimmer key={cell} className="h-4 flex-1" />)}</div>)}</LoadingRegion>}
      <div className="mt-6 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50/80 text-xs uppercase tracking-wide text-slate-500"><tr><th className="px-5 py-3.5">Customer</th><th className="px-5 py-3.5">Service</th><th className="px-5 py-3.5">Schedule</th><th className="px-5 py-3.5">Status</th></tr></thead>
          <tbody>{bookings.data?.items.map((booking) => <tr key={booking.id} className="border-b border-slate-100 last:border-0 hover:bg-slate-50/70"><td className="px-5 py-4"><p className="font-semibold text-slate-900">{booking.user?.name}</p><p className="mt-0.5 text-xs text-slate-500">{booking.user?.email}</p></td><td className="px-5 py-4 font-medium text-slate-700">{booking.service.name}</td><td className="px-5 py-4 text-slate-700">{booking.booking_date}<br /><span className="text-xs text-slate-500">{booking.start_time.slice(0,5)}</span></td><td className="px-5 py-4"><div className="flex flex-wrap items-center gap-2"><StatusBadge status={booking.status} /><select aria-label={`Update status for ${booking.service.name}`} value={booking.status} onChange={(event) => update.mutate({ id: booking.id, status: event.target.value as BookingStatus })} className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-600 outline-none focus:border-blue-500"><option value="PENDING">Pending</option><option value="CONFIRMED">Confirmed</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option><option value="CANCELLED">Cancelled</option></select></div></td></tr>)}</tbody>
        </table>
        {bookings.data?.items.length === 0 && <p className="p-10 text-center text-sm text-slate-500">No bookings yet.</p>}
      </div>
    </>
  );
}
