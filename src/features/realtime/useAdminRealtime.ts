"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  buildAdminRealtimeStreamUrl,
  invalidateQueriesForNotification,
  requestAdminRealtimeTicket,
  type AdminNotificationEvent,
  type AdminRealtimeToast,
} from "./adminRealtime";

export type AdminRealtimeStatus = "connecting" | "live" | "reconnecting";

const TOAST_TTL_MS = 6_000;
const BASE_BACKOFF_MS = 1_000;
const MAX_BACKOFF_MS = 30_000;

export function useAdminRealtime(enabled: boolean) {
  const queryClient = useQueryClient();
  const [toasts, setToasts] = useState<AdminRealtimeToast[]>([]);
  const [status, setStatus] = useState<AdminRealtimeStatus>("connecting");
  const timersRef = useRef(new Map<string, number>());
  const seqRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    clearTimeout(timersRef.current.get(id));
    timersRef.current.delete(id);
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  useEffect(() => {
    if (!enabled) {
      setStatus("connecting");
      return;
    }

    let disposed = false;
    let source: EventSource | null = null;
    let reconnectTimer = 0;
    let attempt = 0;

    const scheduleReconnect = () => {
      if (disposed) return;
      const delay = Math.min(BASE_BACKOFF_MS * 2 ** attempt, MAX_BACKOFF_MS);
      attempt += 1;
      setStatus("reconnecting");
      reconnectTimer = window.setTimeout(() => void connect(), delay);
    };

    const connect = async () => {
      if (disposed) return;
      setStatus(attempt === 0 ? "connecting" : "reconnecting");
      try {
        // Ticket is single-use: request a fresh one on every (re)connect.
        const { ticket } = await requestAdminRealtimeTicket();
        if (disposed) return;
        source = new EventSource(buildAdminRealtimeStreamUrl(ticket));
        source.onopen = () => {
          attempt = 0;
          setStatus("live");
        };
        source.addEventListener("admin_notification", (event) => {
          let payload: AdminNotificationEvent;
          try {
            payload = JSON.parse((event as MessageEvent<string>).data) as AdminNotificationEvent;
          } catch {
            return;
          }
          if (!payload || typeof payload.type !== "string") return;
          invalidateQueriesForNotification(queryClient, payload.type, payload.orderCode);
          seqRef.current += 1;
          const id = `${Date.now()}-${seqRef.current}`;
          setToasts((current) => [
            ...current.slice(-3),
            {
              id,
              type: payload.type,
              title: payload.title || "Cập nhật mới",
              message: payload.message || "",
              orderCode: payload.orderCode,
            },
          ]);
          const timer = window.setTimeout(() => {
            timersRef.current.delete(id);
            setToasts((current) => current.filter((toast) => toast.id !== id));
          }, TOAST_TTL_MS);
          timersRef.current.set(id, timer);
        });
        source.onerror = () => {
          source?.close();
          source = null;
          scheduleReconnect();
        };
      } catch {
        scheduleReconnect();
      }
    };

    void connect();

    return () => {
      disposed = true;
      clearTimeout(reconnectTimer);
      source?.close();
      for (const timer of timersRef.current.values()) clearTimeout(timer);
      timersRef.current.clear();
    };
  }, [enabled, queryClient]);

  return { toasts, dismissToast, status };
}
