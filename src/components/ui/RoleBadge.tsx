import React from "react";
import { Building, Shield } from "lucide-react";
import type { UserRole } from "../../types/auth";
import { getRoleConfig } from "../../utils/roleLabels";
import { Badge } from "./kit";

interface RoleBadgeProps {
  role: UserRole | string;
  showIcon?: boolean;
  className?: string;
}

export const RoleBadge: React.FC<RoleBadgeProps> = ({
  role,
  showIcon = true,
  className,
}) => {
  const config = getRoleConfig(role);
  const Icon = config?.pole === "internal" ? Shield : Building;
  return (
    <Badge tone="neutral" className={className}>
      {config && showIcon && <Icon />}
      <span>{config?.label ?? role}</span>
    </Badge>
  );
};
