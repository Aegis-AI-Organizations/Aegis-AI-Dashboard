import React from "react";
import { STATUS_DETAILS } from "../../constants/scan";
import { Badge } from "./kit";

export const ScanStatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const label = STATUS_DETAILS[status]?.label || status;
  if (status === "COMPLETED")
    return (
      <Badge dot tone="success">
        {label}
      </Badge>
    );
  if (status === "FAILED")
    return (
      <Badge dot tone="critical">
        {label}
      </Badge>
    );
  if (status === "CANCELED" || status === "PENDING")
    return (
      <Badge dot tone="info">
        {label}
      </Badge>
    );
  return <Badge live>{label}</Badge>;
};
