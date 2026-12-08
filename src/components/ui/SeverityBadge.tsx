import React from "react";
import { Badge, type BadgeTone } from "./kit";

const SEVERITIES: Record<string, { label: string; tone: BadgeTone }> = {
  CRITICAL: { label: "Critique", tone: "critical" },
  HIGH: { label: "Haute", tone: "high" },
  MEDIUM: { label: "Moyenne", tone: "medium" },
  LOW: { label: "Faible", tone: "low" },
  INFO: { label: "Info", tone: "info" },
};

export const SeverityBadge: React.FC<{ severity: string }> = ({ severity }) => {
  const config = SEVERITIES[severity.toUpperCase()];
  return (
    <Badge dot tone={config?.tone ?? "info"}>
      {config?.label ?? severity}
    </Badge>
  );
};
