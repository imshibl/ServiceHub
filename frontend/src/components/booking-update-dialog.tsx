"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { BellRing, X } from "lucide-react";
import type { BookingStatusEvent } from "@/hooks/use-booking-status-updates";
import { StatusBadge } from "@/components/status";

export function BookingUpdateDialog({
  update,
  admin,
  onDismiss,
}: {
  update: BookingStatusEvent;
  admin: boolean;
  onDismiss: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  const bookingPath = admin ? "/admin/bookings" : `/bookings/${update.booking_id}`;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="booking-update-title"
      aria-describedby="booking-update-description"
      className="w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/50"
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
    >
      <div className="p-6">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-blue-50 text-blue-700">
              <BellRing size={21} aria-hidden="true" />
            </span>
            <div>
              <h2 id="booking-update-title" className="text-lg font-semibold">
                Service request updated
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Request #{update.booking_id.slice(0, 8)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close notification"
            autoFocus
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <p id="booking-update-description" className="mt-5 text-sm text-slate-600">
          {admin
            ? "A service request status has changed."
            : "Your service request status has changed."}
        </p>
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-600">
          <span>New status:</span>
          <StatusBadge status={update.status} />
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onDismiss}
            className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Dismiss
          </button>
          <Link
            href={bookingPath}
            onClick={onDismiss}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
          >
            View request
          </Link>
        </div>
      </div>
    </dialog>
  );
}
