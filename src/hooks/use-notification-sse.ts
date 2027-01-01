import { useEffect, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { API_BASE_URL } from "@/lib/api-client";
import { useAuthStore } from "@/stores/auth-store";
import { notificationKeys } from "@/hooks/use-notifications";
import { safeStorage } from "@/lib/storage";
import { NotificationItem } from "@/types/notification";

export interface UseNotificationSseOptions {
  onNotification?: (notification: NotificationItem) => void;
}

export function useNotificationSSE(options?: UseNotificationSseOptions) {
  const queryClient = useQueryClient();
  const isInitialized = useAuthStore((state) => state.isInitialized);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const accessToken = useAuthStore((state) => state.accessToken);
  const [isConnected, setIsConnected] = useState(false);

  const onNotificationRef = useRef(options?.onNotification);
  useEffect(() => {
    onNotificationRef.current = options?.onNotification;
  }, [options?.onNotification]);

  useEffect(() => {
    if (!isInitialized || !isAuthenticated) {
      setIsConnected(false);
      return;
    }

    const token = accessToken || safeStorage.getItem("accessToken");
    const streamUrl = new URL(`${API_BASE_URL}/notifications/stream`, window.location.origin);
    if (token) {
      streamUrl.searchParams.set("token", token);
    }

    let eventSource: EventSource | null = null;
    let retryCount = 0;
    const MAX_RETRIES = 5;

    try {
      eventSource = new EventSource(streamUrl.toString(), {
        withCredentials: true,
      });

      eventSource.addEventListener("open", () => {
        retryCount = 0;
        setIsConnected(true);
      });

      eventSource.addEventListener("connected", () => {
        retryCount = 0;
        setIsConnected(true);
      });

      eventSource.addEventListener("unread_count", (event: MessageEvent) => {
        try {
          const payload = JSON.parse(event.data);
          if (typeof payload?.count === "number") {
            queryClient.setQueryData(notificationKeys.unread(), {
              success: true,
              data: { count: payload.count },
            });
          }
        } catch (error) {
          console.error("[SSE] Failed to parse unread_count data:", error);
        }
      });

      eventSource.addEventListener("notification", (event: MessageEvent) => {
        try {
          const notification = JSON.parse(event.data) as NotificationItem;
          // Invalidate inbox list cache so user sees new notification immediately
          queryClient.invalidateQueries({ queryKey: notificationKeys.lists() });
          // Invoke optional notification handler (e.g. snackbar)
          if (onNotificationRef.current) {
            onNotificationRef.current(notification);
          }
        } catch (error) {
          console.error("[SSE] Failed to parse notification data:", error);
        }
      });

      eventSource.onerror = () => {
        setIsConnected(false);
        retryCount += 1;
        // If unauthenticated or exceeded max retry attempts, close connection to prevent reconnection loop
        if (retryCount >= MAX_RETRIES || !useAuthStore.getState().isAuthenticated) {
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
        }
      };
    } catch (error) {
      console.error("[SSE] Failed to establish EventSource connection:", error);
      setIsConnected(false);
    }

    return () => {
      if (eventSource) {
        eventSource.close();
        eventSource = null;
      }
      setIsConnected(false);
    };
  }, [isInitialized, isAuthenticated, accessToken, queryClient]);

  return { isConnected };
}
