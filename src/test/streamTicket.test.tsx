import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../api/Axios";
import { useAuthStore } from "../store/AuthStore";
import {
  openTicketStream,
  STREAM_MAX_DELAY_MS,
  STREAM_MIN_DELAY_MS,
  STREAM_STABLE_AFTER_MS,
} from "../lib/streamTicket";

vi.mock("../api/Axios", () => ({
  api: {
    post: vi.fn(),
    defaults: { baseURL: "http://api.aegis.pre-alpha.local:32564" },
  },
}));

const sources: MockEventSource[] = [];
class MockEventSource {
  onmessage: any = null;
  onerror: any = null;
  onopen: any = null;
  close = vi.fn();
  constructor(public url: string) {
    sources.push(this);
  }
}

const httpError = (status: number, headers: Record<string, string> = {}) =>
  Object.assign(new Error("http"), { response: { status, headers } });

const ok = { data: { ticket: "aegis_sse_x", expires_in: 30 } };
const handlers = () => ({ onMessage: vi.fn(), onError: vi.fn() });
const flush = () => vi.advanceTimersByTimeAsync(0);

describe("openTicketStream", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockReturnValue(0); // no jitter
    vi.spyOn(console, "error").mockImplementation(() => {});
    sources.length = 0;
    useAuthStore.getState().setAuth("tok", {} as any);
    vi.stubGlobal("EventSource", MockEventSource);
    vi.mocked(api.post).mockReset();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("grows the delay exponentially and caps it", async () => {
    vi.mocked(api.post).mockRejectedValue(httpError(500));
    const close = openTicketStream("/scans/stream", handlers());
    await flush();
    const delays = [3000, 6000, 12000, 24000, 30000, 30000];
    for (const d of delays) {
      const before = vi.mocked(api.post).mock.calls.length;
      await vi.advanceTimersByTimeAsync(d - 1);
      expect(api.post).toHaveBeenCalledTimes(before);
      await vi.advanceTimersByTimeAsync(1);
      expect(api.post).toHaveBeenCalledTimes(before + 1);
    }
    expect(STREAM_MIN_DELAY_MS).toBe(3000);
    expect(STREAM_MAX_DELAY_MS).toBe(30000);
    close();
  });

  it("adds jitter but never exceeds the cap or goes below the minimum", async () => {
    vi.mocked(Math.random).mockReturnValue(0.999);
    vi.mocked(api.post).mockRejectedValue(httpError(500));
    const close = openTicketStream("/scans/stream", handlers());
    await flush();
    await vi.advanceTimersByTimeAsync(STREAM_MIN_DELAY_MS - 1);
    expect(api.post).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(STREAM_MIN_DELAY_MS); // <= 1.25x
    expect(api.post).toHaveBeenCalledTimes(2);
    close();
  });

  it("resets the backoff after a connection that stayed open", async () => {
    vi.mocked(api.post).mockResolvedValue(ok);
    const close = openTicketStream("/scans/stream", handlers());
    await flush();
    // quick failure: next delay 3s
    sources[0].onerror();
    await vi.advanceTimersByTimeAsync(3000);
    expect(sources).toHaveLength(2);
    // second quick failure: next delay 6s
    sources[1].onerror();
    await vi.advanceTimersByTimeAsync(5999);
    expect(sources).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(1);
    expect(sources).toHaveLength(3);
    // stable connection, then drop: back to 3s
    sources[2].onopen?.();
    await vi.advanceTimersByTimeAsync(STREAM_STABLE_AFTER_MS + 1);
    sources[2].onerror();
    await vi.advanceTimersByTimeAsync(3000);
    expect(sources).toHaveLength(4);
    close();
  });

  it.each([401, 403])("stops retrying on %i at issuance", async (status) => {
    vi.mocked(api.post).mockRejectedValue(httpError(status));
    const h = handlers();
    openTicketStream("/scans/stream", h);
    await flush();
    await vi.advanceTimersByTimeAsync(5 * STREAM_MAX_DELAY_MS);
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(sources).toHaveLength(0);
    expect(h.onError).toHaveBeenCalled();
  });

  it("honours Retry-After on 429", async () => {
    vi.mocked(api.post)
      .mockRejectedValueOnce(httpError(429, { "retry-after": "45" }))
      .mockResolvedValue(ok);
    const close = openTicketStream("/scans/stream", handlers());
    await flush();
    await vi.advanceTimersByTimeAsync(44_999);
    expect(api.post).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(api.post).toHaveBeenCalledTimes(2);
    close();
  });

  it("falls back to backoff when Retry-After is invalid", async () => {
    vi.mocked(api.post)
      .mockRejectedValueOnce(httpError(429, { "retry-after": "soon" }))
      .mockResolvedValue(ok);
    const close = openTicketStream("/scans/stream", handlers());
    await flush();
    await vi.advanceTimersByTimeAsync(3000);
    expect(api.post).toHaveBeenCalledTimes(2);
    close();
  });

  it("stops retrying once the session is gone", async () => {
    vi.mocked(api.post).mockRejectedValue(new Error("network"));
    useAuthStore.getState().clearAuth();
    openTicketStream("/scans/stream", handlers());
    await flush();
    await vi.advanceTimersByTimeAsync(5 * STREAM_MAX_DELAY_MS);
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it("cleanup cancels a pending reconnect and closes the source", async () => {
    vi.mocked(api.post).mockResolvedValue(ok);
    const close = openTicketStream("/scans/stream", handlers());
    await flush();
    sources[0].onerror();
    close();
    expect(sources[0].close).toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5 * STREAM_MAX_DELAY_MS);
    expect(api.post).toHaveBeenCalledTimes(1);
    expect(sources).toHaveLength(1);
  });
});
