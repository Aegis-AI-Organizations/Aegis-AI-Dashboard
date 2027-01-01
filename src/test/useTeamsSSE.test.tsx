import { render, act, waitFor } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useTeamsSSE } from "../hooks/useTeamsSSE";
import { useAuthStore } from "../store/AuthStore";
import React from "react";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: {
    post: vi.fn(),
    defaults: { baseURL: "http://api.aegis.pre-alpha.local:32564" },
  },
}));

// Robust EventSource Mock
let mockEventSourceInstance: any = null;

class MockEventSource {
  onmessage: ((ev: any) => void) | null = null;
  onerror: ((ev: any) => void) | null = null;
  url: string;
  constructor(url: string) {
    this.url = url;
    mockEventSourceInstance = this;
  }
  close = vi.fn();
}

vi.stubGlobal("EventSource", MockEventSource);

const TestComponent: React.FC<{ onUpdate: () => void }> = ({ onUpdate }) => {
  useTeamsSSE(onUpdate);
  return <div />;
};

describe("useTeamsSSE Hook", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockEventSourceInstance = null;
    vi.mocked(api.post).mockResolvedValue({
      data: { ticket: "aegis_sse_test", expires_in: 30 },
    });
    useAuthStore.getState().setAuth("test-token", {} as any);
  });

  const started = () =>
    waitFor(() => expect(mockEventSourceInstance).not.toBeNull());

  it("initializes EventSource with a stream ticket, not the token", async () => {
    render(<TestComponent onUpdate={vi.fn()} />);
    await started();
    expect(mockEventSourceInstance.url).toContain("ticket=aegis_sse_test");
    expect(mockEventSourceInstance.url).not.toContain("token=");
    expect(mockEventSourceInstance.url).not.toContain("test-token");
    expect(mockEventSourceInstance.url).toContain("/admin/teams/stream");
  });

  it("calls onUpdate for valid non-heartbeat messages", async () => {
    const onUpdate = vi.fn();
    render(<TestComponent onUpdate={onUpdate} />);
    await started();

    act(() => {
      mockEventSourceInstance.onmessage({
        data: JSON.stringify({ event_type: "COMPANY_CREATED" }),
      });
    });

    expect(onUpdate).toHaveBeenCalled();
  });

  it("ignores heartbeat messages", async () => {
    const onUpdate = vi.fn();
    render(<TestComponent onUpdate={onUpdate} />);
    await started();

    act(() => {
      mockEventSourceInstance.onmessage({
        data: JSON.stringify({ event_type: "HEARTBEAT" }),
      });
    });

    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("handles parse errors gracefully", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<TestComponent onUpdate={vi.fn()} />);
    await started();

    act(() => {
      mockEventSourceInstance.onmessage({ data: "invalid-json" });
    });

    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("Failed to parse"),
      expect.any(Error),
    );
  });

  it("handles SSE errors", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    render(<TestComponent onUpdate={vi.fn()} />);
    await started();

    act(() => {
      mockEventSourceInstance.onerror({ error: "failed" });
    });

    expect(consoleSpy).toHaveBeenCalledWith(
      expect.stringContaining("SSE Error"),
    );
  });

  it("closes EventSource on unmount", async () => {
    const { unmount } = render(<TestComponent onUpdate={vi.fn()} />);
    await started();
    const closeSpy = mockEventSourceInstance.close;
    unmount();
    expect(closeSpy).toHaveBeenCalled();
  });
});
