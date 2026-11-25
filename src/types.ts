export type Role = 'admin' | 'analyst' | 'viewer'
export type Severity = 'info' | 'low' | 'medium' | 'high' | 'critical'

export interface User {
  id: string
  email: string
  full_name: string
  role: Role
  mfa_enabled: boolean
  is_active: boolean
  failed_logins: number
  locked_until?: string
  created_at: string
  updated_at: string
}

export interface Asset {
  id: string
  owner_id: string
  type: string
  value: string
  masked_value: string
  label: string
  criticality: number
  status: string
  tags: string[]
  created_at: string
  updated_at: string
}

export interface Scan {
  id: string
  owner_id: string
  provider: string
  target: string
  status: string
  risk_score: number
  source: string
  started_at: string
  finished_at?: string
  raw?: Record<string, unknown>
  created_at: string
}

export interface Finding {
  id: string
  scan_id: string
  owner_id: string
  provider: string
  severity: Severity
  title: string
  description: string
  cve?: string
  score: number
  status: string
  evidence?: Record<string, unknown>
  created_at: string
}

export interface ThreatEvent {
  id: string
  owner_id: string
  source: string
  indicator: string
  severity: Severity
  title: string
  summary: string
  confidence: number
  source_mode: string
  is_read: boolean
  raw?: Record<string, unknown>
  created_at: string
}

export interface Incident {
  id: string
  owner_id: string
  title: string
  description: string
  severity: Severity
  status: string
  asset_id?: string
  created_by: string
  assigned_to?: string
  created_at: string
  updated_at: string
  resolved_at?: string
}

export interface IncidentEvent {
  id: string
  incident_id: string
  owner_id: string
  actor_id: string
  action: string
  note: string
  created_at: string
}

export interface AuditLog {
  id: string
  actor_id?: string
  action: string
  resource_type: string
  resource_id?: string
  ip: string
  user_agent: string
  metadata?: Record<string, unknown>
  created_at: string
}

export interface TrendPoint {
  date: string
  incidents: number
  scans: number
  risk: number
}

export interface BreakdownPoint {
  name: string
  value: number
}

export interface DashboardMetrics {
  risk_score: number
  open_incidents: number
  critical_findings: number
  mttd_hours: number
  mttr_hours: number
  scans_last_7_days: number
  monitored_assets: number
  trend: TrendPoint[]
  severity_breakdown: BreakdownPoint[]
  provider_breakdown: BreakdownPoint[]
  recent_threats: ThreatEvent[]
  recent_incidents: Incident[]
}

export interface TokenResponse {
  access_token: string
  token_type: string
  expires_in: number
  mfa_required?: boolean
  challenge_token?: string
}

export interface MFASetupResponse {
  secret: string
  uri: string
  qr_code: string
  instructions: string
}

export interface ProviderFinding {
  severity: Severity
  title: string
  description: string
  cve?: string
  score: number
  evidence?: Record<string, unknown>
}

export interface ProviderResult {
  provider: string
  source: string
  target: string
  severity: Severity
  score: number
  summary: string
  confidence: number
  indicators: string[]
  raw: Record<string, unknown>
  findings: ProviderFinding[]
}

export interface ScanTriggerResponse {
  scan_ids: string[]
  queued: number
  sandbox: boolean
}

export interface MessageResponse {
  message: string
}

export interface ApiErrorBody {
  error: string
  details?: string | string[]
}

export interface ScanDetail {
  scan: Scan
  findings: Finding[]
}

export interface IncidentDetail {
  incident: Incident
  events: IncidentEvent[]
}

export interface AssetCreatePayload {
  type: string
  value: string
  label: string
  criticality: number
  tags: string[]
}

export interface AssetUpdatePayload {
  label?: string
  criticality?: number
  status?: string
  tags?: string[]
}

export interface IncidentCreatePayload {
  title: string
  description: string
  severity: Severity
  asset_id?: string
}

export interface IncidentUpdatePayload {
  title?: string
  description?: string
  severity?: Severity
  status?: string
  assigned_to?: string
}

export interface RegisterPayload {
  email: string
  password: string
  full_name: string
  role: Role
}
