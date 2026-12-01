"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { api, getToken } from "@/lib/api";
import type { User } from "@/lib/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8000";
const SOCKET_URL = API_URL.replace(/^http/, "ws") + "/api/v1/ws/bookings";

interface BookingStatusEvent {
  type: "booking.status.updated";
  booking_id: string;
  status: string;
}

export function useBookingStatusUpdates(enabled: boolean): void {
  const queryClient = useQueryClient();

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
        let event: BookingStatusEvent;
        try {
          event = JSON.parse(String(message.data)) as BookingStatusEvent;
        } catch {
          return;
        }
        if (event.type !== "booking.status.updated") return;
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
}
