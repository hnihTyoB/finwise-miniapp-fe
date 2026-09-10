import React, { useCallback } from "react";
import { useSnackbar } from "zmp-ui";
import { useNotificationSSE } from "@/hooks/use-notification-sse";
import { NotificationItem } from "@/types/notification";

export const NotificationRealtimeListener: React.FC = () => {
  const { openSnackbar } = useSnackbar();

  const handleNotification = useCallback(
    (notification: NotificationItem) => {
      openSnackbar({
        type: notification.priority === "CRITICAL" ? "error" : "info",
        text: `${notification.title}: ${notification.message}`,
        duration: 4000,
      });
    },
    [openSnackbar],
  );

  useNotificationSSE({
    onNotification: handleNotification,
  });

  return null;
};
