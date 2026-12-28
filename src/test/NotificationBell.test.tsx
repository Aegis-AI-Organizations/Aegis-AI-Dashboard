import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { NotificationBell } from "../components/layout/NotificationBell";
import { api } from "../api/Axios";
import { useNotifications } from "../hooks/useNotifications";
import { useWorkspaces } from "../hooks/useWorkspaces";
import type { AppNotification } from "../lib/notifications";

vi.mock("../api/Axios", () => ({ api: { post: vi.fn() } }));
vi.mock("../hooks/useNotifications", () => ({ useNotifications: vi.fn() }));
vi.mock("../hooks/useWorkspaces", () => ({ useWorkspaces: vi.fn() }));

const navigate = vi.fn();
vi.mock("react-router-dom", async (importOriginal) => {
  const actual = await importOriginal<typeof import("react-router-dom")>();
  return { ...actual, useNavigate: () => navigate };
});

const mockedHook = vi.mocked(useNotifications);
const mockedWorkspaces = vi.mocked(useWorkspaces);

const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

const scan = (over: Partial<AppNotification> = {}): AppNotification => ({
  id: "n-scan",
  type: "scan_completed",
  workspaceId: "ws",
  payload: { scan_id: "s1", target: "example.com" },
  createdAt: ago(2 * 3600_000),
  read: false,
  actionState: "",
  ...over,
});

const invitation = (over: Partial<AppNotification> = {}): AppNotification => ({
  id: "n-inv",
  type: "invitation_received",
  workspaceId: "ws",
  payload: {
    invitation_id: "inv-1",
    invited_by_email: "boss@x.io",
    workspace_name: "Équipe",
  },
  createdAt: ago(60_000),
  read: false,
  actionState: "pending",
  ...over,
});

describe("NotificationBell", () => {
  const markRead = vi.fn();
  const markAllRead = vi.fn();
  const refresh = vi.fn();
  const refetch = vi.fn();

  const setup = (
    notifications: AppNotification[],
    unreadCount = notifications.filter((n) => !n.read).length,
    error = false,
  ) => {
    mockedHook.mockReturnValue({
      notifications,
      unreadCount,
      markRead,
      markAllRead,
      refresh,
      error,
    });
    return render(
      <MemoryRouter>
        <NotificationBell />
      </MemoryRouter>,
    );
  };

  beforeEach(() => {
    vi.clearAllMocks();
    refresh.mockResolvedValue(undefined);
    refetch.mockResolvedValue(undefined);
    vi.mocked(api.post).mockResolvedValue({ data: {} });
    mockedWorkspaces.mockReturnValue({
      workspaces: [],
      isLoading: false,
      refetch,
      createWorkspace: vi.fn(),
      switchWorkspace: vi.fn(),
    });
  });

  it("shows badge count", () => {
    setup([scan(), invitation()], 2);
    expect(
      screen.getByRole("button", { name: "Notifications, 2 non lues" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2")).toBeInTheDocument();
  });

  it("caps the badge at 9+ and hides it at zero", () => {
    const { unmount } = setup([scan()], 12);
    expect(screen.getByText("9+")).toBeInTheDocument();
    unmount();
    setup([scan({ read: true })], 0);
    expect(
      screen.getByRole("button", { name: "Notifications" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
  });

  it("closing marks shown rows read", () => {
    setup([
      scan(),
      invitation({ id: "n-2", actionState: "" }),
      scan({ id: "n-3", read: true }),
    ]);
    fireEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
    expect(markRead).not.toHaveBeenCalled();
    fireEvent.mouseDown(document.body);
    expect(markRead).toHaveBeenCalledTimes(1);
    expect(markRead.mock.calls[0][0].sort()).toEqual(["n-2", "n-scan"]);
  });

  it("accept button calls accept and refreshes", async () => {
    setup([invitation()]);
    fireEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
    fireEvent.click(screen.getByRole("button", { name: "Accepter" }));
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        "/workspaces/invitations/inv-1/accept",
      ),
    );
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    await waitFor(() => expect(refetch).toHaveBeenCalled());
  });

  it("decline button calls decline without refetching workspaces", async () => {
    setup([invitation()]);
    fireEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
    fireEvent.click(screen.getByRole("button", { name: "Refuser" }));
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        "/workspaces/invitations/inv-1/decline",
      ),
    );
    await waitFor(() => expect(refresh).toHaveBeenCalled());
    expect(refetch).not.toHaveBeenCalled();
  });

  it("expired invitation shows no buttons", () => {
    setup([invitation({ actionState: "expired" })]);
    fireEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
    expect(
      screen.queryByRole("button", { name: "Accepter" }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Refuser" }),
    ).not.toBeInTheDocument();
  });

  it("empty state", () => {
    setup([]);
    fireEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
    expect(screen.getByText("Aucune notification")).toBeInTheDocument();
  });

  it("Escape closes", () => {
    setup([scan()]);
    const bell = screen.getByRole("button", { name: /^Notifications/ });
    fireEvent.click(bell);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(bell).toHaveFocus();
    expect(markRead).toHaveBeenCalledWith(["n-scan"]);
  });

  it("clicking a row navigates to its href and marks it read", () => {
    setup([scan()]);
    fireEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
    fireEvent.click(screen.getByText("Scan terminé : example.com"));
    expect(navigate).toHaveBeenCalledWith("/monitoring/s1");
    expect(markRead).toHaveBeenCalledWith(["n-scan"]);
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("orders unread first then read, newest first", () => {
    setup([
      scan({
        id: "old-read",
        read: true,
        createdAt: ago(10_000),
        payload: { scan_id: "a", target: "read-new" },
      }),
      scan({
        id: "unread-old",
        createdAt: ago(5 * 3600_000),
        payload: { scan_id: "b", target: "unread-old" },
      }),
      scan({
        id: "unread-new",
        createdAt: ago(3600_000),
        payload: { scan_id: "c", target: "unread-new" },
      }),
    ]);
    fireEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
    const items = screen.getAllByRole("listitem").map((li) => li.textContent);
    expect(items[0]).toContain("unread-new");
    expect(items[1]).toContain("unread-old");
    expect(items[2]).toContain("read-new");
    expect(screen.getByText("il y a 1 h")).toBeInTheDocument();
  });

  it("mark all read button calls markAllRead", () => {
    setup([scan()]);
    fireEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
    fireEvent.click(
      screen.getByRole("button", { name: "Tout marquer comme lu" }),
    );
    expect(markAllRead).toHaveBeenCalled();
  });

  it("keeps rows and shows a muted message on refresh error", () => {
    setup([scan()], 1, true);
    fireEvent.click(screen.getByRole("button", { name: /^Notifications/ }));
    expect(screen.getByText("Actualisation impossible")).toBeInTheDocument();
    expect(screen.getByText("Scan terminé : example.com")).toBeInTheDocument();
  });
});
