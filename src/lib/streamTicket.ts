import { api } from "../api/Axios";

export const STREAM_RECONNECT_DELAY_MS = 3000;

interface StreamTicketResponse {
  ticket: string;
  expires_in: number;
}

/**
 * Fetch a short-lived, single-use ticket for opening an SSE stream.
 * Native EventSource cannot send an Authorization header, so the ticket
 * (not the access token) is what goes in the URL.
 */
export const fetchStreamTicket = async (): Promise<string> => {
  const response = await api.post<StreamTicketResponse>("/auth/stream-ticket");
  const ticket = response.data?.ticket;
  if (!ticket) {
    throw new Error("Empty stream ticket");
  }
  return ticket;
};

export const buildStreamUrl = (path: string, ticket: string): string => {
  const baseUrl = api.defaults.baseURL || "";
  const fullBase = baseUrl.startsWith("http")
    ? baseUrl
    : window.location.origin + baseUrl;
  const url = new URL(`${fullBase}${path}`);
  url.searchParams.set("ticket", ticket);
  return url.toString();
};

interface TicketStreamHandlers {
  onMessage: (event: MessageEvent) => void;
  /** Called on every stream or ticket error. Must not log the URL. */
  onError: () => void;
}

/**
 * Open an SSE stream authenticated by a fresh ticket. A ticket is single-use,
 * so every (re)connection fetches a new one: on error the stream is closed
 * and reopened after a delay. Returns a cleanup function.
 */
export const openTicketStream = (
  path: string,
  { onMessage, onError }: TicketStreamHandlers,
): (() => void) => {
  let cancelled = false;
  let eventSource: EventSource | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const scheduleReconnect = () => {
    if (cancelled || timer) return;
    timer = setTimeout(() => {
      timer = null;
      void connect();
    }, STREAM_RECONNECT_DELAY_MS);
  };

  const connect = async () => {
    let ticket: string;
    try {
      ticket = await fetchStreamTicket();
    } catch {
      if (cancelled) return;
      console.error("Failed to obtain a stream ticket (will retry)");
      onError();
      scheduleReconnect();
      return;
    }
    if (cancelled) return;

    const source = new EventSource(buildStreamUrl(path, ticket));
    eventSource = source;
    source.onmessage = onMessage;
    source.onerror = () => {
      onError();
      // The used ticket cannot be replayed: drop this connection and
      // reconnect with a new ticket.
      source.close();
      if (eventSource === source) eventSource = null;
      scheduleReconnect();
    };
  };

  void connect();

  return () => {
    cancelled = true;
    if (timer) clearTimeout(timer);
    timer = null;
    eventSource?.close();
    eventSource = null;
  };
};
