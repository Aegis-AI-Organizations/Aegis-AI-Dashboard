import React, { useCallback, useEffect, useState } from "react";
import { AlertCircle, TriangleAlert } from "lucide-react";
import { css } from "styled-system/css";
import { getMyActivity } from "../api/Activity";
import type { ActivityEntry } from "../types/auth";
import { activityLabel, isFailureAction } from "../utils/activityDisplay";
import { formatAuditDate, formatAuditIp } from "../utils/auditDisplay";
import {
  Button,
  Card,
  CardBody,
  CardFooter,
  CardHeader,
  Note,
  text,
} from "./ui/kit";

const PAGE_SIZE = 20;

export const AccountActivity: React.FC = () => {
  const [entries, setEntries] = useState<ActivityEntry[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async (offset: number) => {
    setLoading(true);
    setError(false);
    try {
      const page = await getMyActivity(PAGE_SIZE, offset);
      setEntries((prev) =>
        offset === 0 ? page.entries : [...prev, ...page.entries],
      );
      setTotal(page.total);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(0);
  }, [load]);

  const hasMore = entries.length < total;

  return (
    <Card className={css({ maxW: "720px" })}>
      <CardHeader
        title="Activité du compte"
        sub="Les connexions et changements de sécurité récents sur votre compte."
      />
      <CardBody className={css({ display: "grid", gap: "3" })}>
        {error && (
          <Note tone="danger" icon={AlertCircle}>
            Impossible de charger l'activité du compte.
          </Note>
        )}
        {!loading && !error && entries.length === 0 && (
          <p className={text.muted}>Aucune activité récente.</p>
        )}
        {entries.map((entry) => {
          const { date, time } = formatAuditDate(entry.timestamp);
          return (
            <div
              key={entry.id}
              className={css({
                display: "flex",
                alignItems: "flex-start",
                gap: "2.5",
              })}
            >
              {isFailureAction(entry.action) && (
                <span
                  role="img"
                  aria-label="Avertissement"
                  className={css({ color: "warn", flexShrink: 0, mt: "0.5" })}
                >
                  <TriangleAlert size={16} />
                </span>
              )}
              <div className={css({ minW: "0", overflowWrap: "anywhere" })}>
                <p>{activityLabel(entry.action, entry.actor_is_me)}</p>
                <p className={text.muted}>
                  {`${date}${time ? ` à ${time}` : ""} · ${formatAuditIp(
                    entry.ip_address,
                  )}`}
                </p>
              </div>
            </div>
          );
        })}
      </CardBody>
      {hasMore && (
        <CardFooter className={css({ justifyContent: "flex-end" })}>
          <Button disabled={loading} onClick={() => load(entries.length)}>
            Voir plus
          </Button>
        </CardFooter>
      )}
    </Card>
  );
};
