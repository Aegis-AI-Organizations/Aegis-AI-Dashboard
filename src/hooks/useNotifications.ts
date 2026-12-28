import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "../api/Axios";
import { useAuthStore } from "../store/AuthStore";
import type {
  AppNotification,
  NotificationActionState,
  NotificationType,
} from "../lib/notifications";

const POLL_INTERVAL_MS = 30_000;

interface RawNotification {
  id: string;
  type: NotificationType;
  workspace_id: string;
  payload: Record<string, unknown> | null;
  created_at: string;
  read: boolean;
  action_state?: NotificationActionState | null;
}

const toNotification = (r: RawNotification): AppNotification => ({
  id: r.id,
  type: r.type,
  workspaceId: r.workspace_id,
  payload: r.payload ?? {},
  createdAt: r.created_at,
  read: r.read,
  actionState: r.action_state ?? "",
});

export const useNotifications = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const workspaceId = useAuthStore((s) => s.user?.workspace_id);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState(false);
  const mounted = useRef(true);
  // Latest-request-wins: every fetch and every write bumps the counter so a
  // response that left before a newer state (e.g. optimistic markRead) is dropped.
  const seq = useRef(0);
  const pendingWrites = useRef(0);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    const id = ++seq.current;
    try {
      const { data } = await api.get<{
        notifications: RawNotification[] | null;
        unread_count: number;
      }>("/notifications");
      if (!mounted.current) return;
      if (id !== seq.current || pendingWrites.current > 0) return;
      setNotifications((data.notifications ?? []).map(toNotification));
      setUnreadCount(data.unread_count ?? 0);
      setError(false);
    } catch {
      if (mounted.current && id === seq.current) setError(true);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

    // Workspace switch: drop the previous workspace's data and refetch now
    // (the effect re-runs on workspaceId and start() refreshes immediately).
    seq.current++;
    setNotifications([]);
    setUnreadCount(0);

    let timer: ReturnType<typeof setInterval> | undefined;
    const stop = () => {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    };
    const start = () => {
      stop();
      void refresh();
      timer = setInterval(() => void refresh(), POLL_INTERVAL_MS);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") start();
      else stop();
    };

    if (document.visibilityState === "visible") start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isAuthenticated, workspaceId, refresh]);

  const write = useCallback(
    async (optimistic: () => void, body: { ids?: string[]; all?: boolean }) => {
      pendingWrites.current++;
      seq.current++;
      optimistic();
      let failed = false;
      try {
        const { data } = await api.post<{ unread_count: number }>(
          "/notifications/read",
          body,
        );
        if (mounted.current) setUnreadCount(data.unread_count);
      } catch {
        failed = true;
      } finally {
        pendingWrites.current--;
        seq.current++;
      }
      if (failed) await refresh();
    },
    [refresh],
  );

  const markRead = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      const set = new Set(ids);
      await write(
        () =>
          setNotifications((prev) =>
            prev.map((n) => (set.has(n.id) ? { ...n, read: true } : n)),
          ),
        { ids },
      );
    },
    [write],
  );

  const markAllRead = useCallback(
    () =>
      write(
        () =>
          setNotifications((prev) => prev.map((n) => ({ ...n, read: true }))),
        { all: true },
      ),
    [write],
  );

  return { notifications, unreadCount, markRead, markAllRead, refresh, error };
};
