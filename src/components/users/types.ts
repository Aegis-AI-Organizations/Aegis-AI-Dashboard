export interface User {
  id: string;
  name: string;
  email: string;
  role: string;
  company_id: string;
  is_active?: boolean;
  avatar_url?: string;
}

export interface Company {
  id: string;
  name: string;
  deployment_token: string;
  owner_email: string;
  avatar_url?: string;
  members?: User[];
  isExpanded?: boolean;
}
