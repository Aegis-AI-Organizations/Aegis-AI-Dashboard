import {
  AlertTriangle,
  Bell,
  CheckCircle2,
  FileText,
  Mail,
  ShieldAlert,
  ShieldCheck,
  UserMinus,
  Wallet,
  Wifi,
  WifiOff,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { getRoleLabel } from "../utils/roleLabels";

export type NotificationType =
  | "invitation_received"
  | "invitation_accepted"
  | "invitation_declined"
  | "role_changed"
  | "removed_from_workspace"
  | "scan_completed"
  | "scan_failed"
  | "critical_vulnerability"
  | "report_ready"
  | "agent_connected"
  | "agent_disconnected"
  | "low_balance";

export type NotificationActionState =
  | ""
  | "pending"
  | "accepted"
  | "declined"
  | "expired";

export interface AppNotification {
  id: string;
  type: NotificationType;
  workspaceId: string;
  payload: Record<string, unknown>;
  createdAt: string;
  read: boolean;
  actionState: NotificationActionState;
}

export interface NotificationDescription {
  icon: LucideIcon;
  text: string;
  tone: "info" | "success" | "danger" | "warning";
  href: string;
}

const str = (v: unknown): string => (v == null ? "" : String(v));

export const describeNotification = (
  n: Pick<AppNotification, "type" | "payload">,
): NotificationDescription => {
  const p = n.payload ?? {};
  const scanHref = `/monitoring/${encodeURIComponent(str(p.scan_id))}`;

  switch (n.type) {
    case "invitation_received":
      return {
        icon: Mail,
        text: `${str(p.invited_by_email)} vous a invité à rejoindre « ${str(
          p.workspace_name,
        )} »`,
        tone: "info",
        href: `/workspace-invitation?id=${encodeURIComponent(
          str(p.invitation_id),
        )}`,
      };
    case "invitation_accepted":
      return {
        icon: CheckCircle2,
        text: `${str(p.member_email)} a accepté votre invitation`,
        tone: "success",
        href: "/workspace",
      };
    case "invitation_declined":
      return {
        icon: XCircle,
        text: `${str(p.member_email)} a refusé votre invitation`,
        tone: "warning",
        href: "/workspace",
      };
    case "role_changed":
      return {
        icon: ShieldCheck,
        text: `Votre rôle est maintenant « ${getRoleLabel(str(p.role))} »`,
        tone: "info",
        href: "/workspace",
      };
    case "removed_from_workspace":
      return {
        icon: UserMinus,
        text: `Vous avez été retiré de « ${str(p.workspace_name)} »`,
        tone: "danger",
        href: "/workspace",
      };
    case "scan_completed":
      return {
        icon: CheckCircle2,
        text: `Scan terminé : ${str(p.target)}`,
        tone: "success",
        href: scanHref,
      };
    case "scan_failed":
      return {
        icon: XCircle,
        text: `Scan en échec : ${str(p.target)}`,
        tone: "danger",
        href: scanHref,
      };
    case "critical_vulnerability":
      return {
        icon: ShieldAlert,
        text: `Vulnérabilité critique détectée (×${str(p.count)})`,
        tone: "danger",
        href: scanHref,
      };
    case "report_ready":
      return {
        icon: FileText,
        text: "Rapport prêt",
        tone: "success",
        href: scanHref,
      };
    case "agent_connected":
      return {
        icon: Wifi,
        text: `Agent « ${str(p.agent_name)} » connecté`,
        tone: "success",
        href: "/agents",
      };
    case "agent_disconnected":
      return {
        icon: WifiOff,
        text: `Agent « ${str(p.agent_name)} » déconnecté`,
        tone: "warning",
        href: "/agents",
      };
    case "low_balance":
      return {
        icon: Wallet,
        text: `Solde de jetons bas : ${str(p.balance)} restants`,
        tone: "warning",
        href: "/billing",
      };
    default:
      return {
        icon: n.type ? Bell : AlertTriangle,
        text: "Nouvelle notification",
        tone: "info",
        href: "/",
      };
  }
};
