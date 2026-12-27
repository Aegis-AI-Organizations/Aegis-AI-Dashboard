import React from "react";
import { css } from "styled-system/css";
import { flex } from "styled-system/patterns";
import {
  describeNotification,
  type AppNotification,
} from "../../lib/notifications";

/** Short French relative age: "à l'instant", "il y a 5 min", "il y a 2 h". */
export const formatRelativeAge = (iso: string, now = Date.now()): string => {
  const diff = Math.max(0, now - new Date(iso).getTime());
  const minutes = Math.floor(diff / 60_000);
  if (Number.isNaN(minutes) || minutes < 1) return "à l'instant";
  if (minutes < 60) return `il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `il y a ${days} j`;
  return `il y a ${Math.floor(days / 30)} mois`;
};

const toneIcon = {
  info: css({ w: "4", h: "4", color: "accentInk", flexShrink: 0 }),
  success: css({ w: "4", h: "4", color: "successInk", flexShrink: 0 }),
  danger: css({ w: "4", h: "4", color: "dangerInk", flexShrink: 0 }),
  warning: css({ w: "4", h: "4", color: "warn", flexShrink: 0 }),
} as const;

const actionButton = css({
  h: "28px",
  px: "3",
  borderRadius: "sm",
  fontSize: "xs",
  fontWeight: "500",
  transition: "colors",
  _disabled: { opacity: 0.5, cursor: "not-allowed" },
});

interface NotificationRowProps {
  notification: AppNotification;
  busy: boolean;
  failed: boolean;
  onOpen: (n: AppNotification, href: string) => void;
  onAccept: (n: AppNotification) => void;
  onDecline: (n: AppNotification) => void;
}

export const NotificationRow: React.FC<NotificationRowProps> = ({
  notification: n,
  busy,
  failed,
  onOpen,
  onAccept,
  onDecline,
}) => {
  const { icon: Icon, text, tone, href } = describeNotification(n);
  const showActions =
    n.type === "invitation_received" && n.actionState === "pending";
  const unread = !n.read;

  return (
    <li
      data-unread={unread ? "true" : "false"}
      className={css({
        position: "relative",
        borderBottom: "1px solid {colors.line}",
        _last: { borderBottom: "none" },
        bg: unread ? "tint" : "transparent",
      })}
    >
      {unread && (
        <span
          aria-hidden="true"
          className={css({
            position: "absolute",
            left: "0",
            top: "0",
            bottom: "0",
            w: "2px",
            bg: "accent",
          })}
        />
      )}
      <div
        className={css({
          opacity: unread ? 1 : 0.6,
        })}
      >
        <button
          type="button"
          onClick={() => onOpen(n, href)}
          className={flex({
            w: "full",
            align: "flex-start",
            gap: "3",
            pl: "4",
            pr: "4",
            pt: "3",
            pb: showActions ? "1.5" : "3",
            textAlign: "left",
            _hover: { bg: "tint" },
            transition: "colors",
          })}
        >
          <Icon className={toneIcon[tone]} aria-hidden="true" />
          <span className={css({ flex: 1, minW: "0" })}>
            <span
              className={css({
                display: "block",
                fontSize: "sm",
                color: "fg",
                fontWeight: unread ? "500" : "400",
                lineHeight: "1.4",
              })}
            >
              {text}
            </span>
            <span
              className={css({
                display: "block",
                mt: "0.5",
                fontSize: "xs",
                color: "faint",
              })}
            >
              {formatRelativeAge(n.createdAt)}
            </span>
          </span>
        </button>
        {showActions && (
          <div
            className={flex({
              align: "center",
              gap: "2",
              pl: "11",
              pr: "4",
              pb: "3",
            })}
          >
            <button
              type="button"
              disabled={busy}
              onClick={() => onAccept(n)}
              className={`${actionButton} ${css({
                bg: "accent",
                color: "fg",
                _hover: { bg: "accentHi" },
              })}`}
            >
              Accepter
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => onDecline(n)}
              className={`${actionButton} ${css({
                border: "1px solid {colors.line2}",
                color: "fg2",
                _hover: { bg: "tint2" },
              })}`}
            >
              Refuser
            </button>
            {failed && (
              <span className={css({ fontSize: "xs", color: "dangerInk" })}>
                Action impossible
              </span>
            )}
          </div>
        )}
      </div>
    </li>
  );
};
