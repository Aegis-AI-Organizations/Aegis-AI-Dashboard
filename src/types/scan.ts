export interface CreateScanRequest {
  target_image?: string;
  scope?: "topology" | "custom_image";
  target_node_ids?: string[];
  target_label?: string;
  registry_host?: string;
  registry_username?: string;
  registry_password?: string;
}

export interface CreateScanResponse {
  scan_id: string;
  temporal_workflow_id: string;
  status: string;
}

export interface ScanStatusResponse {
  id: string;
  temporal_workflow_id: string;
  target_image: string;
  target_label?: string;
  status: string;
  started_at?: string;
  completed_at?: string;
  company_name?: string;
  debug_bundle?: string;
}
