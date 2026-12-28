import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useNavigate } from "react-router-dom";
import { Bell } from "lucide-react";
import { css } from "styled-system/css";
import { flex } from "styled-system/patterns";
import { api } from "../../api/Axios";
import { useNotifications } from "../../hooks/useNotifications";
import { useWorkspaces } from "../../hooks/useWorkspaces";
import type { AppNotification } from "../../lib/notifications";
import { NotificationRow } from "./NotificationRow";

const byNewest = (a: AppNotification, b: AppNotification) =>
  new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();

export const NotificationBell: React.FC = () => {
  const { notifications, unreadCount, markRead, markAllRead, refresh, error } =
    useNotifications();
  const { refetch: refetchWorkspaces } = useWorkspaces();
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [failedId, setFailedId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const latest = useRef(notifications);
  latest.current = notifications;

  const sorted = useMemo(() => {
    const unread = notifications.filter((n) => !n.read).sort(byNewest);
    const read = notifications.filter((n) => n.read).sort(byNewest);
    return [...unread, ...read];
  }, [notifications]);

  // Closing marks the unread rows that were on screen as read.
  const close = useCallback(
    (returnFocus: boolean) => {
      setIsOpen(false);
      const ids = latest.current.filter((n) => !n.read).map((n) => n.id);
      if (ids.length > 0) void markRead(ids);
      if (returnFocus) triggerRef.current?.focus();
    },
    [markRead],
  );

  useEffect(() => {
    if (!isOpen) return;
    panelRef.current?.focus();
    const onMouseDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) close(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close(true);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen, close]);

  // close() marks every shown unread row (including this one) as read.
  const handleOpenRow = (_n: AppNotification, href: string) => {
    navigate(href);
    close(false);
  };

  const respond = async (n: AppNotification, action: "accept" | "decline") => {
    const invitationId = String(n.payload.invitation_id ?? "");
    if (!invitationId) return;
    setBusyId(n.id);
    setFailedId(null);
    try {
      await api.post(`/workspaces/invitations/${invitationId}/${action}`);
      if (action === "accept") await refetchWorkspaces();
    } catch {
      setFailedId(n.id);
    } finally {
      await refresh();
      setBusyId(null);
    }
  };

  const badge = unreadCount > 9 ? "9+" : String(unreadCount);
  const label =
    unreadCount > 0
      ? `Notifications, ${unreadCount} non ${unreadCount > 1 ? "lues" : "lue"}`
      : "Notifications";

  return (
    <div ref={containerRef} className={css({ position: "relative" })}>
      <button
        ref={triggerRef}
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={() => (isOpen ? close(false) : setIsOpen(true))}
        className={flex({
          position: "relative",
          align: "center",
          justify: "center",
          w: "32px",
          h: "32px",
          borderRadius: "sm",
          color: "muted",
          _hover: { bg: "tint", color: "fg" },
          transition: "colors",
        })}
      >
        <Bell className={css({ w: "4", h: "4" })} aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className={flex({
              position: "absolute",
              top: "1",
              right: "0.5",
              align: "center",
              justify: "center",
              minW: "4",
              h: "4",
              px: "1",
              borderRadius: "full",
              bg: "accent",
              color: "fg",
              fontSize: "2xs",
              fontWeight: "600",
              lineHeight: "1",
            })}
          >
            {badge}
          </span>
        )}
      </button>

      {isOpen && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label="Notifications"
          tabIndex={-1}
          className={css({
            position: "absolute",
            top: "calc(100% + 6px)",
            right: "0",
            w: "380px",
            maxW: "calc(100vw - 24px)",
            bg: "panel",
            border: "1px solid {colors.line2}",
            borderRadius: "lg",
            boxShadow: "0 40px 100px -20px oklch(0% 0 0 / 0.85)",
            overflow: "hidden",
            zIndex: "50",
            outline: "none",
            animation: "popIn",
            transformOrigin: "top right",
          })}
        >
          <div
            className={flex({
              align: "center",
              justify: "space-between",
              gap: "3",
              px: "4",
              py: "3",
              borderBottom: "1px solid {colors.line}",
            })}
          >
            <h2
              className={css({
                fontSize: "sm",
                fontWeight: "600",
                color: "fg",
              })}
            >
              Notifications
            </h2>
            <button
              type="button"
              onClick={() => void markAllRead()}
              disabled={unreadCount === 0}
              className={css({
                fontSize: "xs",
                color: "accentInk",
                _hover: { textDecoration: "underline" },
                _disabled: { color: "faint", cursor: "default" },
              })}
            >
              Tout marquer comme lu
            </button>
          </div>

          <div className={css({ maxH: "420px", overflowY: "auto" })}>
            {sorted.length === 0 ? (
              <p
                className={css({
                  px: "4",
                  py: "8",
                  fontSize: "sm",
                  color: "faint",
                  textAlign: "center",
                })}
              >
                Aucune notification
              </p>
            ) : (
              <ul>
                {sorted.map((n) => (
                  <NotificationRow
                    key={n.id}
                    notification={n}
                    busy={busyId === n.id}
                    failed={failedId === n.id}
                    onOpen={handleOpenRow}
                    onAccept={(row) => void respond(row, "accept")}
                    onDecline={(row) => void respond(row, "decline")}
                  />
                ))}
              </ul>
            )}
          </div>

          {error && (
            <p
              role="status"
              className={css({
                px: "4",
                py: "2",
                fontSize: "xs",
                color: "muted",
                borderTop: "1px solid {colors.line}",
              })}
            >
              Actualisation impossible
            </p>
          )}
        </div>
      )}
    </div>
  );
};
