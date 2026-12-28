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
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [error, setError] = useState(false);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    try {
      const { data } = await api.get<{
        notifications: RawNotification[] | null;
        unread_count: number;
      }>("/notifications");
      if (!mounted.current) return;
      setNotifications((data.notifications ?? []).map(toNotification));
      setUnreadCount(data.unread_count ?? 0);
      setError(false);
    } catch {
      if (mounted.current) setError(true);
    }
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return;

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
  }, [isAuthenticated, refresh]);

  const sendRead = useCallback(
    async (body: { ids?: string[]; all?: boolean }) => {
      const { data } = await api.post<{ unread_count: number }>(
        "/notifications/read",
        body,
      );
      if (mounted.current) setUnreadCount(data.unread_count);
    },
    [],
  );

  const markRead = useCallback(
    async (ids: string[]) => {
      if (ids.length === 0) return;
      const set = new Set(ids);
      setNotifications((prev) =>
        prev.map((n) => (set.has(n.id) ? { ...n, read: true } : n)),
      );
      try {
        await sendRead({ ids });
      } catch {
        await refresh();
      }
    },
    [sendRead, refresh],
  );

  const markAllRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    try {
      await sendRead({ all: true });
    } catch {
      await refresh();
    }
  }, [sendRead, refresh]);

  return { notifications, unreadCount, markRead, markAllRead, refresh, error };
};
