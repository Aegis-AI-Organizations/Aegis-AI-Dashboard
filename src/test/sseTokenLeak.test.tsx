import { render, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import React from "react";
import { useTeamsSSE } from "../hooks/useTeamsSSE";
import { useScanStream } from "../hooks/useScanStream";
import { useScans } from "../hooks/useScans";
import { useTopologySSE } from "../hooks/useTopologySSE";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: {
    get: vi.fn().mockResolvedValue({ data: [] }),
    post: vi.fn(),
    defaults: { baseURL: "http://api.aegis.pre-alpha.local:32564" },
  },
}));

const TICKET = "aegis_sse_secret-ticket";

const TOKEN = "super-secret-access-token";
let es: any = null;

class MockEventSource {
  onmessage: ((ev: any) => void) | null = null;
  onerror: ((ev: any) => void) | null = null;
  url: string;
  constructor(url: string) {
    this.url = url;
    es = this;
  }
  close = vi.fn();
}

const hooks: Record<string, () => void> = {
  useTeamsSSE: () => useTeamsSSE(() => {}),
  useScanStream: () => useScanStream("scan-1"),
  useScans: () => {
    useScans();
  },
  useTopologySSE: () => {
    useTopologySSE();
  },
};

const Harness: React.FC<{ hook: () => void }> = ({ hook }) => {
  hook();
  return <div />;
};

describe("SSE hooks keep the access token out of URLs and logs", () => {
  let spies: ReturnType<typeof vi.spyOn>[];

  beforeEach(() => {
    es = null;
    vi.mocked(api.post).mockResolvedValue({
      data: { ticket: TICKET, expires_in: 30 },
    });
    vi.stubGlobal("EventSource", MockEventSource);
    useAuthStore.getState().setAuth(TOKEN, {} as any);
    spies = (["log", "info", "warn", "error", "debug"] as const).map((m) =>
      vi.spyOn(console, m).mockImplementation(() => {}),
    );
  });

  afterEach(() => {
    spies.forEach((s) => s.mockRestore());
    vi.unstubAllGlobals();
  });

  it.each(Object.keys(hooks))("%s", async (name) => {
    const { unmount } = render(<Harness hook={hooks[name]} />);
    await waitFor(() => expect(es).not.toBeNull());
    // Only the short-lived ticket is in the URL, never the access token
    expect(es.url).toContain(`ticket=${TICKET}`);
    expect(es.url).not.toContain(TOKEN);
    expect(es.url).not.toContain("token=");

    act(() => {
      // Real browsers pass an Event whose target is the EventSource (with .url)
      es.onerror?.({ type: "error", target: es, currentTarget: es });
      es.onmessage?.({ data: "not-json" });
    });
    unmount();

    for (const spy of spies) {
      for (const call of spy.mock.calls) {
        const text = call
          .map((a) => {
            try {
              return typeof a === "string" ? a : JSON.stringify(a);
            } catch {
              return String(a);
            }
          })
          .join(" ");
        expect(text).not.toContain(TOKEN);
        expect(text).not.toContain(TICKET);
        expect(text).not.toContain("/stream");
      }
    }
  });
});
