import React from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { format } from "date-fns";
import { fr } from "date-fns/locale";
import { css } from "styled-system/css";
import { toAuditDate, type AuditTimestamp } from "../../utils/auditDisplay";

interface UsageData {
  date: AuditTimestamp;
  total_consumed: number;
}

interface Props {
  data: UsageData[];
}

export const BillingUsageChart: React.FC<Props> = ({ data }) => {
  const formattedData = data.map((item) => {
    const date = toAuditDate(item.date);
    return {
      ...item,
      formattedDate: date ? format(date, "dd MMM", { locale: fr }) : "—",
    };
  });

  return (
    <div className={css({ w: "full", h: "260px" })}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={formattedData}>
          <defs>
            <linearGradient id="colorUsage" x1="0" y1="0" x2="0" y2="1">
              <stop
                offset="5%"
                stopColor="var(--colors-accent-ink)"
                stopOpacity={0.18}
              />
              <stop
                offset="95%"
                stopColor="var(--colors-accent-ink)"
                stopOpacity={0}
              />
            </linearGradient>
          </defs>
          <CartesianGrid vertical={false} stroke="var(--colors-line)" />
          <XAxis
            dataKey="formattedDate"
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--colors-muted)", fontSize: 12 }}
            dy={10}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fill: "var(--colors-muted)", fontSize: 12 }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "var(--colors-surface2)",
              border: "1px solid var(--colors-line2)",
              borderRadius: "8px",
              color: "var(--colors-fg)",
            }}
            itemStyle={{ color: "var(--colors-fg2)" }}
          />
          <Area
            type="monotone"
            isAnimationActive={false}
            dataKey="total_consumed"
            name="Jetons consommés"
            stroke="var(--colors-accent-ink)"
            fillOpacity={1}
            fill="url(#colorUsage)"
            strokeWidth={2}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};
