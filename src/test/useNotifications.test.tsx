import { renderHook, act } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { useNotifications } from "../hooks/useNotifications";
import { describeNotification } from "../lib/notifications";
import type { NotificationType } from "../lib/notifications";
import { useAuthStore } from "../store/AuthStore";
import { api } from "../api/Axios";

vi.mock("../api/Axios", () => ({
  api: { get: vi.fn(), post: vi.fn() },
}));

const item = (id: string, read = false) => ({
  id,
  type: "scan_completed",
  workspace_id: "ws-1",
  payload: { scan_id: "s1", target: "example.com" },
  created_at: "2026-12-27T10:00:00Z",
  read,
  action_state: "",
});

const setVisibility = (state: "visible" | "hidden") => {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
};

describe("useNotifications", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.clearAllMocks();
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
    useAuthStore.getState().setAuth("tok", {
      id: "u-1",
      email: "ada@example.com",
      name: "Ada",
      workspace_id: "ws-1",
      role: "owner",
    } as any);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("polls every 30s", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { notifications: [item("n1")], unread_count: 1 },
    });
    const { result } = renderHook(() => useNotifications());
    await act(async () => {});
    expect(api.get).toHaveBeenCalledTimes(1);
    expect(result.current.unreadCount).toBe(1);
    expect(result.current.notifications[0]).toMatchObject({
      id: "n1",
      workspaceId: "ws-1",
      createdAt: "2026-12-27T10:00:00Z",
      actionState: "",
    });

    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(api.get).toHaveBeenCalledTimes(2);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(api.get).toHaveBeenCalledTimes(3);
  });

  it("refetches immediately when the active workspace changes", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { notifications: [item("n1")], unread_count: 1 },
    });
    const { result } = renderHook(() => useNotifications());
    await act(async () => {});
    expect(api.get).toHaveBeenCalledTimes(1);

    vi.mocked(api.get).mockResolvedValue({
      data: { notifications: [item("n9")], unread_count: 4 },
    });
    await act(async () => {
      useAuthStore.getState().setAuth("tok2", {
        id: "u-1",
        email: "ada@example.com",
        name: "Ada",
        workspace_id: "ws-2",
        role: "owner",
      } as any);
    });
    expect(api.get).toHaveBeenCalledTimes(2);
    expect(result.current.notifications.map((n) => n.id)).toEqual(["n9"]);
    expect(result.current.unreadCount).toBe(4);
  });

  it("pauses when hidden", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { notifications: [], unread_count: 0 },
    });
    renderHook(() => useNotifications());
    await act(async () => {});
    expect(api.get).toHaveBeenCalledTimes(1);

    await act(async () => {
      setVisibility("hidden");
      await vi.advanceTimersByTimeAsync(120_000);
    });
    expect(api.get).toHaveBeenCalledTimes(1);

    await act(async () => {
      setVisibility("visible");
    });
    expect(api.get).toHaveBeenCalledTimes(2);
  });

  it("does not poll when logged out", async () => {
    useAuthStore.getState().clearAuth();
    renderHook(() => useNotifications());
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(api.get).not.toHaveBeenCalled();
  });

  it("keeps last value on error", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { notifications: [item("n1")], unread_count: 1 },
    });
    const { result } = renderHook(() => useNotifications());
    await act(async () => {});
    expect(result.current.error).toBe(false);

    vi.mocked(api.get).mockRejectedValueOnce(new Error("boom"));
    await act(async () => {
      await vi.advanceTimersByTimeAsync(30_000);
    });
    expect(result.current.error).toBe(true);
    expect(result.current.notifications).toHaveLength(1);
    expect(result.current.unreadCount).toBe(1);
  });

  it("markRead updates optimistically and syncs the unread count", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { notifications: [item("n1"), item("n2")], unread_count: 2 },
    });
    vi.mocked(api.post).mockResolvedValue({ data: { unread_count: 1 } });
    const { result } = renderHook(() => useNotifications());
    await act(async () => {});

    await act(async () => {
      await result.current.markRead(["n1"]);
    });
    expect(api.post).toHaveBeenCalledWith("/notifications/read", {
      ids: ["n1"],
    });
    expect(result.current.notifications.map((n) => n.read)).toEqual([
      true,
      false,
    ]);
    expect(result.current.unreadCount).toBe(1);
  });

  it("drops a poll response that was in flight during markRead", async () => {
    vi.mocked(api.get).mockResolvedValueOnce({
      data: { notifications: [item("n1")], unread_count: 1 },
    });
    const { result } = renderHook(() => useNotifications());
    await act(async () => {});

    let resolveGet!: (v: unknown) => void;
    vi.mocked(api.get).mockReturnValueOnce(
      new Promise((r) => (resolveGet = r)) as never,
    );
    vi.mocked(api.post).mockResolvedValue({ data: { unread_count: 0 } });
    let inflight!: Promise<void>;
    act(() => {
      inflight = result.current.refresh();
    });
    await act(async () => {
      await result.current.markRead(["n1"]);
    });
    await act(async () => {
      resolveGet({ data: { notifications: [item("n1")], unread_count: 1 } });
      await inflight;
    });
    expect(result.current.notifications[0].read).toBe(true);
    expect(result.current.unreadCount).toBe(0);
  });

  it("markAllRead marks everything read", async () => {
    vi.mocked(api.get).mockResolvedValue({
      data: { notifications: [item("n1"), item("n2")], unread_count: 2 },
    });
    vi.mocked(api.post).mockResolvedValue({ data: { unread_count: 0 } });
    const { result } = renderHook(() => useNotifications());
    await act(async () => {});

    await act(async () => {
      await result.current.markAllRead();
    });
    expect(api.post).toHaveBeenCalledWith("/notifications/read", {
      all: true,
    });
    expect(result.current.notifications.every((n) => n.read)).toBe(true);
    expect(result.current.unreadCount).toBe(0);
  });
});

describe("describeNotification", () => {
  const base = {
    id: "n",
    workspaceId: "ws",
    createdAt: "2026-12-27T10:00:00Z",
    read: false,
    actionState: "" as const,
  };
  const cases: [NotificationType, Record<string, unknown>, string, string][] = [
    [
      "invitation_received",
      {
        invitation_id: "i1",
        workspace_name: "Espace X",
        role: "viewer",
        invited_by_email: "marie@x.io",
      },
      "marie@x.io vous a invité à rejoindre « Espace X »",
      "/workspace-invitation?id=i1",
    ],
    [
      "invitation_accepted",
      { invitation_id: "i1", workspace_name: "E", member_email: "a@b.c" },
      "a@b.c a accepté votre invitation",
      "/workspace",
    ],
    [
      "invitation_declined",
      { invitation_id: "i1", workspace_name: "E", member_email: "a@b.c" },
      "a@b.c a refusé votre invitation",
      "/workspace",
    ],
    [
      "role_changed",
      { workspace_name: "E", role: "viewer" },
      "Votre rôle est maintenant « Viewer (Panel) »",
      "/workspace",
    ],
    [
      "removed_from_workspace",
      { workspace_name: "Espace X" },
      "Vous avez été retiré de « Espace X »",
      "/workspace",
    ],
    [
      "scan_completed",
      { scan_id: "s1", target: "example.com" },
      "Scan terminé : example.com",
      "/monitoring/s1",
    ],
    [
      "scan_failed",
      { scan_id: "s1", target: "example.com" },
      "Scan en échec : example.com",
      "/monitoring/s1",
    ],
    [
      "critical_vulnerability",
      { scan_id: "s1", count: 3 },
      "Vulnérabilité critique détectée (×3)",
      "/monitoring/s1",
    ],
    ["report_ready", { scan_id: "s1" }, "Rapport prêt", "/monitoring/s1"],
    [
      "agent_connected",
      { agent_id: "a1", agent_name: "srv" },
      "Agent « srv » connecté",
      "/agents",
    ],
    [
      "agent_disconnected",
      { agent_id: "a1", agent_name: "srv" },
      "Agent « srv » déconnecté",
      "/agents",
    ],
    [
      "low_balance",
      { balance: 5 },
      "Solde de jetons bas : 5 restants",
      "/billing",
    ],
  ];

  it("describeNotification covers every type", () => {
    for (const [type, payload, text, href] of cases) {
      const d = describeNotification({ ...base, type, payload });
      expect(d.text).toBe(text);
      expect(d.href).toBe(href);
      expect(d.icon).toBeTruthy();
      expect(["info", "success", "danger", "warning"]).toContain(d.tone);
    }
  });

  it("falls back for unknown types", () => {
    const d = describeNotification({
      ...base,
      type: "weird" as NotificationType,
      payload: {},
    });
    expect(d.text).toBe("Nouvelle notification");
  });
});
