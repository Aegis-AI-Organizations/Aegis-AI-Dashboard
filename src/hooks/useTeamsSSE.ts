import { useEffect } from "react";
import { devLog, openTicketStream } from "../lib/streamTicket";
import { useAuthStore } from "../store/AuthStore";

export const useTeamsSSE = (onUpdate: () => void) => {
  const token = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (typeof EventSource === "undefined") {
      return;
    }

    devLog("🔌 Listening to team updates stream");
    const close = openTicketStream("/admin/teams/stream", {
      onMessage: (event) => {
        try {
          const update = JSON.parse(event.data);
          devLog("Team update received:", update);

          if (update.event_type !== "HEARTBEAT") {
            onUpdate();
          }
        } catch (err) {
          console.error("Failed to parse SSE data in useTeamsSSE:", err);
        }
      },
      onError: () => {
        console.error("SSE Error in useTeamsSSE (reconnecting)");
      },
    });

    return () => {
      devLog("🔌 Closing team updates stream");
      close();
    };
  }, [onUpdate, token]);
};
