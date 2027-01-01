import { api } from "../api/Axios";
import { useAuthStore } from "../store/AuthStore";

export const STREAM_MIN_DELAY_MS = 3000;
export const STREAM_MAX_DELAY_MS = 30000;
/** A connection open at least this long counts as healthy: backoff resets. */
export const STREAM_STABLE_AFTER_MS = 10000;
const MAX_RETRY_AFTER_MS = 120000;

/** Console output for connection lifecycle, dev builds only. */
export const devLog = (...args: unknown[]) => {
  if (import.meta.env.DEV) console.log(...args);
};

const backoffDelay = (attempt: number): number => {
  const base = Math.min(
    STREAM_MAX_DELAY_MS,
    STREAM_MIN_DELAY_MS * 2 ** attempt,
  );
  return Math.min(STREAM_MAX_DELAY_MS, base * (1 + 0.25 * Math.random()));
};

const errorStatus = (err: unknown): number | undefined =>
  (err as { response?: { status?: number } })?.response?.status;

const retryAfterMs = (err: unknown): number | undefined => {
  const headers = (err as { response?: { headers?: Record<string, unknown> } })
    ?.response?.headers;
  const raw = headers?.["retry-after"];
  const seconds = typeof raw === "string" ? Number(raw) : NaN;
  if (!Number.isFinite(seconds) || seconds < 0) return undefined;
  return Math.min(seconds * 1000, MAX_RETRY_AFTER_MS);
};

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
 * and reopened after an exponential backoff with jitter. Retries stop on
 * 401/403 at issuance (the axios interceptor already attempted one silent
 * refresh and handles logout) or once the session is gone. Returns a cleanup
 * function.
 */
export const openTicketStream = (
  path: string,
  { onMessage, onError }: TicketStreamHandlers,
): (() => void) => {
  let cancelled = false;
  let eventSource: EventSource | null = null;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let attempt = 0;

  const scheduleReconnect = (minDelay = 0) => {
    if (cancelled || timer) return;
    const delay = Math.max(backoffDelay(attempt), minDelay);
    attempt += 1;
    timer = setTimeout(() => {
      timer = null;
      void connect();
    }, delay);
  };

  const connect = async () => {
    let ticket: string;
    try {
      ticket = await fetchStreamTicket();
    } catch (err) {
      if (cancelled) return;
      const status = errorStatus(err);
      console.error(
        `Failed to obtain a stream ticket${status ? ` (HTTP ${status})` : ""}`,
      );
      onError();
      if (
        status === 401 ||
        status === 403 ||
        !useAuthStore.getState().accessToken
      ) {
        return; // session invalid: the normal logout flow takes over
      }
      scheduleReconnect(status === 429 ? retryAfterMs(err) : undefined);
      return;
    }
    if (cancelled) return;

    const source = new EventSource(buildStreamUrl(path, ticket));
    eventSource = source;
    let openedAt: number | null = null;
    source.onopen = () => {
      openedAt = Date.now();
    };
    source.onmessage = onMessage;
    source.onerror = () => {
      onError();
      if (
        openedAt !== null &&
        Date.now() - openedAt >= STREAM_STABLE_AFTER_MS
      ) {
        attempt = 0;
      }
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
