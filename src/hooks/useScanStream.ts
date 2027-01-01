import { useEffect, useState } from "react";
import { openTicketStream } from "../lib/streamTicket";
import { useAuthStore } from "../store/AuthStore";

export interface ScanStatusUpdate {
  scan_id: string;
  status: string;
}

export const useScanStream = (scanId?: string) => {
  const [lastUpdate, setLastUpdate] = useState<ScanStatusUpdate | null>(null);
  const token = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    // Guard against environments (e.g., jsdom in tests) where EventSource is not available.
    if (typeof EventSource === "undefined") {
      console.warn(
        "EventSource is not available in this environment; scan status stream disabled.",
      );
      return;
    }

    console.log("🔌 Connecting to status stream");
    const close = openTicketStream(
      scanId ? `/scans/${scanId}/stream` : "/scans/stream",
      {
        onMessage: (event) => {
          try {
            const data: ScanStatusUpdate = JSON.parse(event.data);
            setLastUpdate(data);
          } catch (err) {
            console.error("Failed to parse SSE data:", err);
          }
        },
        onError: () => {
          console.error("SSE Error (reconnecting with a new ticket)");
        },
      },
    );

    return () => {
      console.log("🔌 Closing status stream");
      close();
    };
  }, [scanId, token]);

  return lastUpdate;
};
