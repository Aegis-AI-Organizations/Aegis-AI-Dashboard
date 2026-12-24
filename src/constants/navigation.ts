import type { ComponentType } from "react";
import {
  Building2,
  CreditCard,
  KeyRound,
  LayoutDashboard,
  Network,
  Radar,
  ScrollText,
  Server,
  Settings,
  User,
  Users,
} from "lucide-react";
import type { UserRole } from "../types/auth";

export type NavItem = {
  icon: ComponentType<{ className?: string }>;
  /** Same name in the sidebar, the mobile bar, the command palette and the page title. */
  label: string;
  path: string;
  roles: UserRole[];
  /**
   * Reachable via ⌘K and direct URL, but left out of the sidebar because the
   * user menu already links there (avoids listing the same destination twice).
   */
  hideFromSidebar?: boolean;
};

/** A ⌘K-only destination: a specific tab or action, not a full page of its own. */
export type CommandItem = NavItem & {
  state?: Record<string, unknown>;
  /** Extra terms the query can match, beyond the label itself. */
  keywords?: string[];
};

const ALL_ROLES: UserRole[] = [
  "superadmin",
  "admin",
  "billing_aegis",
  "technicien",
  "support",
  "owner",
  "operateur",
  "viewer",
];
const OPERATORS: UserRole[] = [
  "superadmin",
  "admin",
  "technicien",
  "support",
  "owner",
  "operateur",
];

/** Single source of truth for the app navigation. */
export const NAV_ITEMS: NavItem[] = [
  {
    icon: LayoutDashboard,
    label: "Tableau de bord",
    path: "/",
    roles: ALL_ROLES,
  },
  { icon: Radar, label: "Scans", path: "/vulnerabilities", roles: OPERATORS },
  { icon: Network, label: "Topologie", path: "/topology", roles: OPERATORS },
  {
    icon: Users,
    label: "Équipes",
    path: "/users",
    roles: ["superadmin", "admin", "owner"],
  },
  {
    icon: Server,
    label: "Agents",
    path: "/agents",
    roles: ["superadmin", "admin", "owner"],
  },
  {
    icon: CreditCard,
    label: "Facturation",
    path: "/billing",
    roles: ["superadmin", "admin", "billing_aegis", "owner"],
  },
  {
    icon: ScrollText,
    label: "Journal d'audit",
    path: "/audit",
    roles: ["superadmin", "owner"],
  },
  {
    icon: Settings,
    label: "Paramètres",
    path: "/settings",
    roles: ALL_ROLES,
    hideFromSidebar: true,
  },
  {
    icon: Building2,
    label: "Entreprise",
    path: "/company-settings",
    roles: ["owner"],
    hideFromSidebar: true,
  },
];

/** ⌘K-only destinations: tabs or actions one level below a full page. */
export const COMMAND_ITEMS: CommandItem[] = [
  {
    icon: User,
    label: "Profil",
    path: "/settings",
    state: { tab: "profil" },
    keywords: ["nom", "email", "identifiant", "photo", "avatar", "compte"],
    roles: ALL_ROLES,
  },
  {
    icon: KeyRound,
    label: "Sécurité du compte",
    path: "/settings",
    state: { tab: "securite" },
    keywords: [
      "mot de passe",
      "password",
      "securite",
      "connexion",
      "identifiant",
    ],
    roles: ALL_ROLES,
  },
];

/** Navigation entries the given role may open (all of them while the user is loading). */
export const navItemsFor = (role?: UserRole | null) =>
  role ? NAV_ITEMS.filter((item) => item.roles.includes(role)) : NAV_ITEMS;

/** Every ⌘K-searchable destination the given role may open: full pages plus sub-tabs. */
export const commandItemsFor = (role?: UserRole | null): CommandItem[] => [
  ...navItemsFor(role),
  ...(role
    ? COMMAND_ITEMS.filter((item) => item.roles.includes(role))
    : COMMAND_ITEMS),
];
