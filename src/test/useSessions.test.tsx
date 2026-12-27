import { renderHook, waitFor, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { useSessions } from "../hooks/useSessions";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: { get: vi.fn(), post: vi.fn() },
}));

describe("useSessions Hook", () => {
  beforeEach(() => vi.clearAllMocks());

  it("fetches sessions on mount", async () => {
    const mockSessions = [
      {
        id: "s1",
        device_name: "Mac",
        browser: "Chrome",
        os: "macOS",
        ip_address: "1.2.3.4",
        country: "France",
        city: "Paris",
        created_at: "2026-12-20T10:00:00Z",
        last_active_at: "2026-12-24T09:00:00Z",
        is_current: true,
      },
    ];
    (api.get as any).mockResolvedValue({ data: { sessions: mockSessions } });
    const { result } = renderHook(() => useSessions());
    await waitFor(() => expect(result.current.sessions).toEqual(mockSessions));
    expect(api.get).toHaveBeenCalledWith("/auth/sessions");
  });

  it("defaults optional fields omitted by the backend to empty values", async () => {
    (api.get as any).mockResolvedValue({
      data: {
        sessions: [
          {
            id: "s1",
            created_at: "2026-12-20T10:00:00Z",
            last_active_at: "2026-12-24T09:00:00Z",
          },
        ],
      },
    });
    const { result } = renderHook(() => useSessions());
    await waitFor(() => expect(result.current.sessions).toHaveLength(1));
    expect(result.current.sessions[0]).toMatchObject({
      id: "s1",
      device_name: "",
      browser: "",
      city: "",
      country: "",
      is_current: false,
    });
  });

  it("revokeSession posts to the revoke endpoint and refetches", async () => {
    (api.get as any).mockResolvedValue({ data: { sessions: [] } });
    (api.post as any).mockResolvedValue({ data: { success: true } });
    const { result } = renderHook(() => useSessions());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await result.current.revokeSession("s2");
    });
    expect(api.post).toHaveBeenCalledWith("/auth/sessions/s2/revoke");
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it("revokeOtherSessions posts to the revoke-others endpoint and refetches", async () => {
    (api.get as any).mockResolvedValue({ data: { sessions: [] } });
    (api.post as any).mockResolvedValue({ data: { revoked_count: 2 } });
    const { result } = renderHook(() => useSessions());
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    await act(async () => {
      await result.current.revokeOtherSessions();
    });
    expect(api.post).toHaveBeenCalledWith("/auth/sessions/revoke-others");
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it("handles fetch errors", async () => {
    (api.get as any).mockRejectedValue({
      response: { data: { error: "Erreur" } },
    });
    const { result } = renderHook(() => useSessions());
    await waitFor(() => expect(result.current.error).toBe("Erreur"));
    expect(result.current.sessions).toEqual([]);
  });
});
