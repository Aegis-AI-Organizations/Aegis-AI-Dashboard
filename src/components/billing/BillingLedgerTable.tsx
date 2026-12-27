import React from "react";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { css } from "styled-system/css";
import { Badge, Table, text } from "../ui/kit";
import { toAuditDate, type AuditTimestamp } from "../../utils/auditDisplay";

interface LedgerEntry {
  id: string;
  amount: number;
  reason: string;
  scan_id?: string;
  created_at: AuditTimestamp;
}

// System-generated reasons are stored as keys; show them in French.
const REASON_LABELS: Record<string, string> = {
  welcome: "Crédit de bienvenue",
};

interface Props {
  entries: LedgerEntry[];
}

export const BillingLedgerTable: React.FC<Props> = ({ entries }) => (
  <Table>
    <thead>
      <tr>
        <th>Date</th>
        <th>Type</th>
        <th>Montant</th>
        <th>Motif</th>
      </tr>
    </thead>
    <tbody>
      {entries.map((entry) => {
        const date = toAuditDate(entry.created_at);
        return (
          <tr key={entry.id}>
            <td className={css({ whiteSpace: "nowrap" })}>
              {date
                ? format(date, "dd MMM yyyy HH:mm", { locale: fr })
                : "Date inconnue"}
            </td>
            <td>
              <Badge tone={entry.amount > 0 ? "success" : "neutral"} dot>
                {entry.amount > 0 ? "Crédit" : "Débit"}
              </Badge>
            </td>
            <td className={css({ whiteSpace: "nowrap", color: "fg!" })}>
              {entry.amount > 0 ? "+" : ""}
              {entry.amount} jetons
            </td>
            <td className={css({ minW: "200px" })}>
              {REASON_LABELS[entry.reason] ?? entry.reason}
              {entry.scan_id && (
                <div className={`${text.mono} ${css({ color: "faint" })}`}>
                  Scan {entry.scan_id.substring(0, 8)}...
                </div>
              )}
            </td>
          </tr>
        );
      })}
      {entries.length === 0 && (
        <tr>
          <td colSpan={4} className={css({ textAlign: "center", py: "12!" })}>
            Aucun historique de transaction disponible.
          </td>
        </tr>
      )}
    </tbody>
  </Table>
);
