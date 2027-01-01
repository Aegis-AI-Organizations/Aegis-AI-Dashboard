import { renderHook, waitFor, act } from "@testing-library/react";
import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { useCreateScan } from "../hooks/useCreateScan";
import { useAgentStatus } from "../hooks/useAgentStatus";
import { useDownloadReport } from "../hooks/useDownloadReport";
import { useEvidences } from "../hooks/useEvidences";
import { useExpiringToken } from "../hooks/useExpiringToken";
import { useScanPolling } from "../hooks/useScanPolling";
import { useScans } from "../hooks/useScans";
import { useScanStream } from "../hooks/useScanStream";
import { useVulnerabilities } from "../hooks/useVulnerabilities";
import { api } from "../api/Axios";
import { useAuthStore } from "../store/AuthStore";
import { STREAM_MIN_DELAY_MS } from "../lib/streamTicket";

vi.mock("../api/Axios", () => ({
  api: {
    get: vi.fn(),
    post: vi.fn(),
    defaults: {
      baseURL: "http://api.aegis.pre-alpha.local:32564",
    },
  },
}));

describe("dashboard hooks", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.getState().setAuth("test-access-token", {} as any);
    (api.post as any).mockResolvedValue({
      data: { ticket: "aegis_sse_test", expires_in: 30 },
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("loads scans sorted by most recent first", async () => {
    (api.get as any).mockResolvedValue({
      data: [
        {
          id: "old",
          temporal_workflow_id: "wf-old",
          target_image: "nginx:1",
          status: "COMPLETED",
          started_at: "2025-01-01T10:00:00.000Z",
        },
        {
          id: "new",
          temporal_workflow_id: "wf-new",
          target_image: "nginx:2",
          status: "RUNNING",
          started_at: "2025-01-02T10:00:00.000Z",
        },
      ],
    });

    const { result } = renderHook(() => useScans());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.error).toBeNull();
    expect(result.current.scans.map((scan) => scan.id)).toEqual(["new", "old"]);
  });

  it("updates scan status real-time via SSE", async () => {
    (api.get as any).mockResolvedValue({
      data: [
        {
          id: "scan-1",
          status: "RUNNING",
          started_at: "2025-01-01T10:00:00.000Z",
        },
      ],
    });

    const { result } = renderHook(() => useScans());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await waitFor(() => expect(window.EventSource).toHaveBeenCalled());

    // Simulate an SSE update
    const eventSourceInstance = (window.EventSource as any).mock.results.at(
      -1,
    ).value;

    await act(async () => {
      eventSourceInstance.onmessage({
        data: JSON.stringify({ scan_id: "scan-1", status: "COMPLETED" }),
      } as MessageEvent);
    });

    await waitFor(() =>
      expect(result.current.scans[0].status).toBe("COMPLETED"),
    );

    // Simulate an error to cover onerror
    await act(async () => {
      eventSourceInstance.onerror(new Error("sse error"));
    });
    // onerror should just log and not crash

    // Simulate a message for an unknown scan to cover refetch branch
    await act(async () => {
      eventSourceInstance.onmessage({
        data: JSON.stringify({ scan_id: "unknown", status: "RUNNING" }),
      });
    });
    // This should trigger a refetch - we can check api.get calls
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it("exposes a friendly scans error message on fetch failure", async () => {
    (api.get as any).mockRejectedValue(new Error("boom"));

    const { result } = renderHook(() => useScans());

    await waitFor(() => {
      expect(result.current.error).toBe(
        "Impossible de charger l'historique des pentests.",
      );
    });
  });

  it("loads agent status summary", async () => {
    (api.get as any).mockResolvedValueOnce({
      data: {
        total_agents: 2,
        active_agents: 1,
        inactive_agents: 1,
        last_seen: "2026-05-18T09:00:00.000Z",
      },
    });

    const { result } = renderHook(() => useAgentStatus());

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(api.get).toHaveBeenCalledWith("/agents/status");
    expect(result.current.summary.total_agents).toBe(2);
    expect(result.current.summary.active_agents).toBe(1);
    expect(result.current.summary.inactive_agents).toBe(1);
    expect(result.current.error).toBeNull();
  });

  it("exposes a friendly agent status error message on fetch failure", async () => {
    (api.get as any).mockRejectedValueOnce(new Error("boom"));

    const { result } = renderHook(() => useAgentStatus());

    await waitFor(() => {
      expect(result.current.error).toBe(
        "Impossible de charger l'état des agents.",
      );
    });
    expect(result.current.summary.total_agents).toBe(0);
  });

  it("creates a scan and reports validation or API failures", async () => {
    const { result } = renderHook(() => useCreateScan());

    (api.post as any).mockResolvedValueOnce({
      data: {
        scan_id: "scan-1",
        temporal_workflow_id: "wf-1",
        status: "PENDING",
      },
    });

    await act(async () => {
      const response = await result.current.createScan({
        targetNodeIds: ["container-b", "container-a"],
        targetLabel: "2 cibles",
      });
      expect(response?.scan_id).toBe("scan-1");
    });
    expect(api.post).toHaveBeenCalledWith("/scans", {
      scope: "topology",
      target_image: "topology:container-a,container-b",
      target_node_ids: ["container-a", "container-b"],
      target_label: "2 cibles",
    });

    (api.post as any).mockRejectedValueOnce({
      response: {
        status: 500,
        data: { message: "API failure" },
      },
    });

    await act(async () => {
      const response = await result.current.createScan();
      expect(response).toBeNull();
    });
    expect(result.current.error).toBe("API failure");

    (api.post as any).mockRejectedValueOnce({
      response: {
        status: 500,
        data: { error: "Topology scan refused" },
      },
    });

    await act(async () => {
      const response = await result.current.createScan({
        targetNodeIds: ["container-a"],
      });
      expect(response).toBeNull();
    });
    expect(result.current.error).toBe("Topology scan refused");
  });

  it("downloads the report through a temporary anchor element", async () => {
    (api.get as any).mockResolvedValue({
      data: new Blob(["pdf content"], { type: "application/pdf" }),
    });

    // Mock window.URL methods which are not available in JSDOM
    window.URL.createObjectURL = vi.fn(() => "blob:test");
    window.URL.revokeObjectURL = vi.fn();

    const appendChild = vi.spyOn(document.body, "appendChild");
    const removeChild = vi.spyOn(document.body, "removeChild");
    const click = vi.fn();
    const originalCreateElement = document.createElement.bind(document);
    const createElement = vi
      .spyOn(document, "createElement")
      .mockImplementation((tagName) => {
        const element = originalCreateElement(tagName);
        if (tagName === "a") {
          element.click = click;
        }
        return element;
      });

    const { result } = renderHook(() => useDownloadReport());

    await act(async () => {
      await result.current.downloadReport("scan-42");
    });

    await waitFor(() => expect(click).toHaveBeenCalledTimes(1));
    expect(appendChild).toHaveBeenCalled();
    expect(removeChild).toHaveBeenCalled();
    expect(result.current.error).toBeNull();
    expect(window.URL.revokeObjectURL).toHaveBeenCalledWith("blob:test");

    createElement.mockRestore();
    (window.URL.createObjectURL as any).mockRestore?.();
    (window.URL.revokeObjectURL as any).mockRestore?.();
  });

  it("polls an active scan until a terminal status is returned", async () => {
    vi.useFakeTimers();
    (api.get as any).mockResolvedValue({
      data: {
        id: "scan-42",
        temporal_workflow_id: "wf-42",
        target_image: "nginx:latest",
        status: "COMPLETED",
      },
    });

    const { result } = renderHook(() => useScanPolling("scan-42", "RUNNING"));

    await act(async () => {
      await vi.advanceTimersByTimeAsync(2500);
      await Promise.resolve();
    });

    expect(result.current.scanStatus).toBe("COMPLETED");
  });

  it("loads vulnerabilities and evidences, then resets when ids are missing", async () => {
    (api.get as any)
      .mockResolvedValueOnce({
        data: [
          {
            id: "vuln-1",
            vuln_type: "SQLi",
            severity: "HIGH",
            target_endpoint: "/login",
            description: "Injection found",
            discovered_at: "2025-01-02T10:00:00.000Z",
          },
        ],
      })
      .mockResolvedValueOnce({
        data: [
          {
            id: "evidence-1",
            vulnerability_id: "vuln-1",
            payload_used: "' OR 1=1 --",
            loot_data: { rows: 1 },
            captured_at: "2025-01-02T10:00:00.000Z",
          },
        ],
      });

    const { result: vulnerabilities } = renderHook(() =>
      useVulnerabilities("scan-1"),
    );
    const { result: evidences } = renderHook(() => useEvidences("vuln-1"));

    await waitFor(() =>
      expect(vulnerabilities.current.vulnerabilities).toHaveLength(1),
    );
    await waitFor(() => expect(evidences.current.evidences).toHaveLength(1));

    const { result: emptyVulnerabilities } = renderHook(() =>
      useVulnerabilities(undefined),
    );
    const { result: emptyEvidences } = renderHook(() => useEvidences(null));

    expect(emptyVulnerabilities.current.vulnerabilities).toEqual([]);
    expect(emptyEvidences.current.evidences).toEqual([]);
  });

  describe("useScanStream", () => {
    const waitForStream = () =>
      waitFor(() => expect(window.EventSource).toHaveBeenCalled());

    it("connects to a specific scan stream when scanId is provided", async () => {
      const { result } = renderHook(() => useScanStream("scan-123"));
      await waitForStream();
      expect(api.post).toHaveBeenCalledWith("/auth/stream-ticket");
      expect(window.EventSource).toHaveBeenCalledWith(
        expect.stringContaining("/scans/scan-123/stream?ticket=aegis_sse_test"),
      );
      expect(result.current).toBeNull();
    });

    it("connects to the global stream when scanId is omitted", async () => {
      renderHook(() => useScanStream());
      await waitForStream();
      expect(window.EventSource).toHaveBeenCalledWith(
        expect.stringContaining("/scans/stream?ticket=aegis_sse_test"),
      );
    });

    it("gets a fresh ticket when reconnecting after an error", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      (api.post as any)
        .mockResolvedValueOnce({ data: { ticket: "first", expires_in: 30 } })
        .mockResolvedValueOnce({ data: { ticket: "second", expires_in: 30 } });
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      renderHook(() => useScanStream("scan-123"));
      await waitForStream();
      const first = (window.EventSource as any).mock.results[0].value;

      await act(async () => {
        first.onerror(new Error("network error"));
        await vi.advanceTimersByTimeAsync(STREAM_MIN_DELAY_MS * 1.25 + 10);
      });

      expect(first.close).toHaveBeenCalled();
      expect(api.post).toHaveBeenCalledTimes(2);
      expect(window.EventSource).toHaveBeenCalledTimes(2);
      expect((window.EventSource as any).mock.calls[1][0]).toContain(
        "ticket=second",
      );
      consoleSpy.mockRestore();
    });

    it("retries without leaking secrets when the ticket request fails", async () => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      (api.post as any)
        .mockRejectedValueOnce(new Error("boom"))
        .mockResolvedValueOnce({ data: { ticket: "later", expires_in: 30 } });
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      renderHook(() => useScanStream("scan-123"));

      await act(async () => {
        await vi.advanceTimersByTimeAsync(STREAM_MIN_DELAY_MS * 1.25 + 10);
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        "Failed to obtain a stream ticket",
      );
      expect(window.EventSource).toHaveBeenCalledTimes(1);
      expect((window.EventSource as any).mock.calls[0][0]).toContain(
        "ticket=later",
      );
      consoleSpy.mockRestore();
    });

    it("updates state when receiving a message", async () => {
      const { result } = renderHook(() => useScanStream("scan-123"));
      await waitForStream();
      const eventSourceInstance = (window.EventSource as any).mock.results[0]
        .value;

      await act(async () => {
        eventSourceInstance.onmessage({
          data: JSON.stringify({ scan_id: "scan-123", status: "RUNNING" }),
        });
      });

      expect(result.current).toEqual({
        scan_id: "scan-123",
        status: "RUNNING",
      });
    });

    it("handles malformed JSON messages gracefully", async () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      renderHook(() => useScanStream("scan-123"));
      await waitForStream();
      const eventSourceInstance = (window.EventSource as any).mock.results[0]
        .value;

      await act(async () => {
        eventSourceInstance.onmessage({ data: "invalid-json" });
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        "Failed to parse SSE data:",
        expect.any(Error),
      );
      consoleSpy.mockRestore();
    });

    it("logs errors from the event source", async () => {
      const consoleSpy = vi
        .spyOn(console, "error")
        .mockImplementation(() => {});
      renderHook(() => useScanStream("scan-123"));
      await waitForStream();
      const eventSourceInstance = (window.EventSource as any).mock.results[0]
        .value;

      await act(async () => {
        eventSourceInstance.onerror(new Error("network error"));
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        "SSE Error (reconnecting with a new ticket)",
      );
      consoleSpy.mockRestore();
    });

    it("closes the connection on unmount", async () => {
      const { unmount } = renderHook(() => useScanStream("scan-123"));
      await waitForStream();
      const eventSourceInstance = (window.EventSource as any).mock.results[0]
        .value;

      unmount();
      expect(eventSourceInstance.close).toHaveBeenCalled();
    });

    it("handles missing EventSource in the environment", () => {
      const originalEventSource = window.EventSource;
      delete (window as any).EventSource;
      const consoleSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

      renderHook(() => useScanStream("scan-123"));

      expect(consoleSpy).toHaveBeenCalledWith(
        "EventSource is not available in this environment; scan status stream disabled.",
      );

      (window as any).EventSource = originalEventSource;
      consoleSpy.mockRestore();
    });
  });

  describe("useExpiringToken", () => {
    afterEach(() => {
      vi.useRealTimers();
    });

    it("returns null label and not expired when there is no token", () => {
      const { result } = renderHook(() => useExpiringToken(null));
      expect(result.current).toEqual({
        isExpired: false,
        remainingLabel: null,
      });
    });

    it("returns null label and not expired when expiresAt is an empty string", () => {
      const { result } = renderHook(() => useExpiringToken(""));
      expect(result.current).toEqual({
        isExpired: false,
        remainingLabel: null,
      });
    });

    it("counts down and flips to expired at zero", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date("2026-12-23T10:00:00Z"));
      const expiresAt = "2026-12-23T10:00:05Z";

      const { result } = renderHook(() => useExpiringToken(expiresAt));
      expect(result.current).toEqual({
        isExpired: false,
        remainingLabel: "00:05",
      });

      act(() => {
        vi.advanceTimersByTime(6000);
      });
      expect(result.current).toEqual({
        isExpired: true,
        remainingLabel: "00:00",
      });
    });
  });
});
