import { useEffect } from "react";
import { openTicketStream } from "../lib/streamTicket";
import { useAuthStore } from "../store/AuthStore";

export const useTeamsSSE = (onUpdate: () => void) => {
  const token = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (typeof EventSource === "undefined") {
      return;
    }

    console.log("🔌 Listening to team updates stream");
    const close = openTicketStream("/admin/teams/stream", {
      onMessage: (event) => {
        try {
          const update = JSON.parse(event.data);
          console.log("Team update received:", update);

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
      console.log("🔌 Closing team updates stream");
      close();
    };
  }, [onUpdate, token]);
};
