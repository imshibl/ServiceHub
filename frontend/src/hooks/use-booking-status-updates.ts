"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api, getToken } from "@/lib/api";
import type { BookingStatus, User } from "@/lib/types";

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

    const connect = async () => {
      try {
        await api<User>("/api/v1/auth/me");
      } catch {
        return;
      }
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
        void queryClient.invalidateQueries({ queryKey: ["admin-bookings"] });
        void queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
        void queryClient.invalidateQueries({ queryKey: ["my-bookings-page"] });
        void queryClient.invalidateQueries({ queryKey: ["booking"] });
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

    void connect();
    return () => {
      active = false;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, [enabled, queryClient]);

  return [enabled ? latestUpdate : null, () => setLatestUpdate(null)];
}
