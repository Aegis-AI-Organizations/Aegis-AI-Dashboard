export type UserRole =
  | "superadmin"
  | "admin"
  | "billing_aegis"
  | "technicien"
  | "support"
  | "owner"
  | "billing_client"
  | "operateur"
  | "viewer";

export type WorkspaceVisibility = "private" | "shared";

export interface User {
  id: string;
  email: string;
  name: string;
  workspace_id: string;
  company_name?: string;
  role: UserRole;
  avatar_url?: string;
  workspace_visibility?: WorkspaceVisibility;
  totp_enabled?: boolean;
  // Omitted by the gateway when 0/false: treat missing as 0/false.
  recovery_codes_remaining?: number;
  recovery_codes_generated?: boolean;
  // Omitted by the gateway when 0: treat missing as 0.
  passkey_count?: number;
  // RFC3339, omitted by the gateway when no security recovery is pending.
  pending_security_recovery_at?: string;
}

export interface Workspace {
  id: string;
  name: string;
  visibility: WorkspaceVisibility;
  role: UserRole;
  active: boolean;
}

export interface AuthState {
  accessToken: string | null;
  user: User | null;
  isAuthenticated: boolean;
  isHydrating: boolean;
  setAuth: (token: string, user: User) => void;
  clearAuth: () => void;
  setHydrating: (isHydrating: boolean) => void;
}

export type MfaMethod = "totp" | "passkey";

export interface LoginMfaChallenge {
  requires_totp?: boolean;
  mfa_methods?: MfaMethod[];
  mfa_token: string;
}

export interface ActivityEntry {
  id: string;
  action: string;
  // Omitted by the gateway when empty/false: treat missing as ""/false.
  ip_address: string;
  // RFC3339.
  timestamp: string;
  actor_is_me: boolean;
}

export interface ActivityPage {
  entries: ActivityEntry[];
  total: number;
}
