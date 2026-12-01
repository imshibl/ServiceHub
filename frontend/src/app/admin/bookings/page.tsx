"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppLayout } from "@/components/layout";
import { api } from "@/lib/api";
import type { Booking, BookingStatus, PaginatedResponse } from "@/lib/types";

export default function AdminBookingsPage() {
  const queryClient = useQueryClient();
  const bookings = useQuery({ queryKey: ["admin-bookings"], queryFn: () => api<PaginatedResponse<Booking>>("/api/v1/admin/bookings?page_size=100") });
  const update = useMutation({
    mutationFn: ({ id, status }: { id: string; status: BookingStatus }) => api<Booking>(`/api/v1/admin/bookings/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),
    onSuccess: () => { toast.success("Booking status updated"); queryClient.invalidateQueries({ queryKey: ["admin-bookings"] }); queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] }); },
    onError: (error) => toast.error(error.message),
  });
  return (
    <AppLayout admin>
      <h1 className="text-2xl font-bold">Bookings</h1>
      <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 text-xs uppercase text-slate-500"><tr><th className="px-4 py-3">Customer</th><th className="px-4 py-3">Service</th><th className="px-4 py-3">Schedule</th><th className="px-4 py-3">Status</th></tr></thead>
          <tbody>{bookings.data?.items.map((booking) => <tr key={booking.id} className="border-b border-slate-100 last:border-0"><td className="px-4 py-4"><p className="font-medium">{booking.user?.name}</p><p className="text-xs text-slate-500">{booking.user?.email}</p></td><td className="px-4 py-4">{booking.service.name}</td><td className="px-4 py-4">{booking.booking_date}<br /><span className="text-slate-500">{booking.start_time.slice(0,5)}</span></td><td className="px-4 py-4"><select value={booking.status} onChange={(event) => update.mutate({ id: booking.id, status: event.target.value as BookingStatus })} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5"><option>PENDING</option><option>CONFIRMED</option><option>IN_PROGRESS</option><option>COMPLETED</option><option>CANCELLED</option></select></td></tr>)}</tbody>
        </table>
        {bookings.data?.items.length === 0 && <p className="p-10 text-center text-sm text-slate-500">No bookings found.</p>}
      </div>
    </AppLayout>
  );
}
