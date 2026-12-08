import React from "react";
import { format, parseISO } from "date-fns";
import { fr } from "date-fns/locale";
import { css } from "styled-system/css";
import { Badge, Table, text } from "../ui/kit";

interface LedgerEntry {
  id: string;
  amount: number;
  reason: string;
  scan_id?: string;
  created_at: string;
}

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
      {entries.map((entry) => (
        <tr key={entry.id}>
          <td className={css({ whiteSpace: "nowrap" })}>
            {format(parseISO(entry.created_at), "dd MMM yyyy HH:mm", {
              locale: fr,
            })}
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
            {entry.reason}
            {entry.scan_id && (
              <div className={`${text.mono} ${css({ color: "faint" })}`}>
                Scan {entry.scan_id.substring(0, 8)}...
              </div>
            )}
          </td>
        </tr>
      ))}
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
