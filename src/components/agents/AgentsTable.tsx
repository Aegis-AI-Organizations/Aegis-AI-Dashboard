import React, { useEffect, useRef } from "react";
import { css, cx } from "styled-system/css";
import { Badge, Table, text } from "../ui/kit";

export type Agent = {
  id: string;
  workspace_id: string;
  name: string;
  status: string;
  last_seen: string | null;
  created_at: string;
};

const nowrap = css({ whiteSpace: "nowrap" });

const STATUS_LABELS: Record<string, string> = {
  RUNNING: "En ligne",
  IDLE: "Inactif",
  OFFLINE: "Hors ligne",
  ERROR: "Erreur",
};

const CRITICAL_STATUSES = new Set(["OFFLINE", "ERROR"]);

export const AgentsTable: React.FC<{
  agents: Agent[];
  /** Deep-linked from the ⌘K agent search: highlights and scrolls to it. */
  highlightId?: string;
}> = ({ agents, highlightId }) => {
  const highlightedRef = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    highlightedRef.current?.scrollIntoView?.({
      block: "center",
      behavior: "smooth",
    });
  }, [highlightId]);

  return (
    <Table>
      <thead>
        <tr>
          <th>Agent</th>
          <th>Statut</th>
          <th>Dernier heartbeat</th>
          <th>Enregistré le</th>
        </tr>
      </thead>
      <tbody>
        {agents.map((agent) => (
          <tr
            key={agent.id}
            ref={agent.id === highlightId ? highlightedRef : undefined}
            className={
              agent.id === highlightId ? css({ bg: "tint2" }) : undefined
            }
          >
            <td className={nowrap}>
              <span
                className={css({
                  display: "block",
                  color: "fg",
                  fontWeight: "500",
                })}
              >
                {agent.name || "Agent sans nom"}
              </span>
              <span
                className={cx(
                  text.mono,
                  css({ display: "block", color: "muted" }),
                )}
              >
                {agent.id}
              </span>
            </td>
            <td>
              {agent.status === "RUNNING" ? (
                <Badge tone="success" live>
                  En ligne
                </Badge>
              ) : (
                <Badge
                  tone={
                    CRITICAL_STATUSES.has(agent.status) ? "critical" : "neutral"
                  }
                  dot
                >
                  {STATUS_LABELS[agent.status] || agent.status}
                </Badge>
              )}
            </td>
            <td className={nowrap}>
              {agent.last_seen
                ? new Date(agent.last_seen).toLocaleString("fr-FR")
                : "Jamais"}
            </td>
            <td className={nowrap}>
              {agent.created_at
                ? new Date(agent.created_at).toLocaleDateString("fr-FR")
                : "-"}
            </td>
          </tr>
        ))}
      </tbody>
    </Table>
  );
};
