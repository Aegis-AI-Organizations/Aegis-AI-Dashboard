import React, { useCallback, useEffect, useState } from "react";
import { Info } from "lucide-react";
import { css } from "styled-system/css";
import { api } from "../api/Axios";
import { useAuthStore } from "../store/AuthStore";
import {
  auditActionLabel,
  formatAuditDate,
  formatAuditIp,
  type AuditTimestamp,
} from "../utils/auditDisplay";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  CodeBlock,
  Dialog,
  EmptyState,
  SkeletonRows,
  Table,
  text,
  type BadgeTone,
} from "./ui/kit";

interface AuditLog {
  id: string;
  user_id: string;
  workspace_id: string;
  action: string;
  target_type: string;
  target_id: string;
  details: string; // JSON string
  ip_address: string;
  timestamp: AuditTimestamp;
}

const LIMIT = 50;

const TARGETS: Record<string, string> = {
  SCAN: "Scan",
  USER: "Membre",
  COMPANY: "Entreprise",
};

export const parseDetails = (detailsStr: string) => {
  try {
    return JSON.parse(detailsStr);
  } catch {
    return detailsStr;
  }
};

export const getActionTone = (action: string): BadgeTone => {
  if (action.includes("CREATE")) return "success";
  if (action.includes("STOP") || action.includes("DELETE")) return "critical";
  return "neutral";
};

const sub = css({ fontSize: "xs", color: "faint" });

export const AuditTrail: React.FC = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState<AuditLog | null>(null);
  const currentUserId = useAuthStore((s) => s.user?.id);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get(
        `/admin/audit-logs?limit=${LIMIT}&offset=${offset}`,
      );
      setLogs(data.logs || []);
      setTotal(data.total || 0);
    } catch (err) {
      console.error("Failed to fetch audit logs", err);
    } finally {
      setLoading(false);
    }
  }, [offset]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  return (
    <Card>
      <CardHeader
        title="Activité"
        sub={`${total} entrée${total > 1 ? "s" : ""}`}
      >
        <Button
          size="sm"
          onClick={() => setOffset(Math.max(0, offset - LIMIT))}
          disabled={offset === 0}
        >
          Précédent
        </Button>
        <span className={text.mono}>
          {Math.floor(offset / LIMIT) + 1} / {Math.ceil(total / LIMIT) || 1}
        </span>
        <Button
          size="sm"
          onClick={() => setOffset(offset + LIMIT)}
          disabled={offset + LIMIT >= total}
        >
          Suivant
        </Button>
      </CardHeader>

      {loading ? (
        <SkeletonRows rows={8} />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={Info}
          title="Aucune activité enregistrée dans le journal."
        />
      ) : (
        <Table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Acteur</th>
              <th>Action</th>
              <th>Cible</th>
              <th>Adresse IP</th>
              <th aria-label="Détails" />
            </tr>
          </thead>
          <tbody>
            {logs.map((log) => {
              const when = formatAuditDate(log.timestamp);
              return (
                <tr key={log.id}>
                  <td className={css({ whiteSpace: "nowrap" })}>
                    {when.date} <span className={sub}>{when.time}</span>
                  </td>
                  <td className={text.mono}>
                    {log.user_id === currentUserId
                      ? "Vous"
                      : `${log.user_id.substring(0, 8)}…`}
                  </td>
                  <td>
                    <Badge tone={getActionTone(log.action)} dot>
                      {auditActionLabel(log.action)}
                    </Badge>
                  </td>
                  <td>
                    {TARGETS[log.target_type] ?? log.target_type}
                    <div className={`${text.mono} ${css({ color: "faint" })}`}>
                      {log.target_id.substring(0, 12)}...
                    </div>
                  </td>
                  <td className={text.mono}>
                    {log.ip_address ? formatAuditIp(log.ip_address) : "Interne"}
                  </td>
                  <td className={css({ textAlign: "right" })}>
                    <Button
                      variant="ghost"
                      size="sm"
                      icon
                      title="Voir les détails"
                      onClick={() => setSelected(log)}
                    >
                      <Info />
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </Table>
      )}

      <Dialog
        open={selected !== null}
        onClose={() => setSelected(null)}
        title={selected ? auditActionLabel(selected.action) : ""}
        size="md"
      >
        {selected && (
          <CodeBlock>
            {JSON.stringify(parseDetails(selected.details), null, 2)}
          </CodeBlock>
        )}
      </Dialog>
    </Card>
  );
};
