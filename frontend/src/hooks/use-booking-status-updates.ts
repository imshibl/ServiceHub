"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getToken } from "@/lib/api";
import type { Booking, BookingStatus, PaginatedResponse } from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const SOCKET_URL = API_URL.replace(/^http/, "ws") + "/api/v1/ws/bookings";

export interface BookingStatusEvent {
  type: "booking.status.updated";
  booking_id: string;
  status: BookingStatus;
}

const BOOKING_STATUSES: BookingStatus[] = [
  "PENDING",
  "CONFIRMED",
  "IN_PROGRESS",
  "COMPLETED",
  "CANCELLED",
];

function isBookingStatusEvent(value: unknown): value is BookingStatusEvent {
  if (typeof value !== "object" || value === null) return false;
  const event = value as Record<string, unknown>;
  return (
    event.type === "booking.status.updated" &&
    typeof event.booking_id === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(event.booking_id) &&
    typeof event.status === "string" &&
    BOOKING_STATUSES.includes(event.status as BookingStatus)
  );
}

export function useBookingStatusUpdates(
  enabled: boolean,
): [BookingStatusEvent | null, () => void] {
  const queryClient = useQueryClient();
  const [latestUpdate, setLatestUpdate] = useState<BookingStatusEvent | null>(null);

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let socket: WebSocket | null = null;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let reconnectDelay = 1000;

    const connect = () => {
      if (!active) return;
      const token = getToken();
      if (!token) return;

      socket = new WebSocket(SOCKET_URL);
      socket.onopen = () => {
        reconnectDelay = 1000;
        socket?.send(JSON.stringify({ type: "auth", token }));
      };
      socket.onmessage = (message) => {
        let payload: unknown;
        try {
          payload = JSON.parse(String(message.data)) as unknown;
        } catch {
          return;
        }
        if (!isBookingStatusEvent(payload)) return;
        setLatestUpdate(payload);
        for (const queryKey of [["admin-bookings"], ["my-bookings"], ["my-bookings-page"]]) {
          queryClient.setQueryData<PaginatedResponse<Booking>>(queryKey, (current) =>
            current && {
              ...current,
              items: current.items.map((booking) =>
                booking.id === payload.booking_id
                  ? { ...booking, status: payload.status }
                  : booking,
              ),
            },
          );
        }
        queryClient.setQueryData<Booking>(["booking", payload.booking_id], (current) =>
          current ? { ...current, status: payload.status } : current,
        );
        void queryClient.invalidateQueries({ queryKey: ["admin-dashboard"] });
      };
      socket.onclose = () => {
        if (!active) return;
        reconnectTimer = setTimeout(() => {
          reconnectDelay = Math.min(reconnectDelay * 2, 30_000);
          void connect();
        }, reconnectDelay);
      };
    };

    connect();
    return () => {
      active = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [enabled, queryClient]);

  return [enabled ? latestUpdate : null, () => setLatestUpdate(null)];
}
