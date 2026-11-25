import { api } from './client'
import type {
  Asset,
  AssetCreatePayload,
  AssetUpdatePayload,
  AuditLog,
  DashboardMetrics,
  Finding,
  Incident,
  IncidentCreatePayload,
  IncidentDetail,
  IncidentEvent,
  IncidentUpdatePayload,
  MFASetupResponse,
  MessageResponse,
  ProviderResult,
  RegisterPayload,
  Scan,
  ScanDetail,
  ScanTriggerResponse,
  ThreatEvent,
  TokenResponse,
  User,
} from '../types'

export const authApi = {
  login: (email: string, password: string, code?: string) =>
    api.post<TokenResponse>('/auth/login', {
      email,
      password,
      ...(code ? { code } : {}),
    }),
  verifyMFA: (challenge: string, code: string) =>
    api.post<TokenResponse>('/auth/mfa/verify', { challenge_token: challenge, code }),
  me: () => api.get<User>('/auth/me'),
  logout: () => api.post<MessageResponse>('/auth/logout'),
  setupMFA: () => api.post<MFASetupResponse>('/auth/mfa/setup'),
  enableMFA: (code: string) => api.post<MessageResponse>('/auth/mfa/enable', { code }),
  disableMFA: (code: string, password: string) => api.post<MessageResponse>('/auth/mfa/disable', { code, password }),
  register: (payload: RegisterPayload) => api.post<User>('/auth/register', payload),
}

export const assetApi = {
  list: (limit = 100, offset = 0) => api.get<Asset[]>('/assets', { params: { limit, offset } }),
  get: (id: string) => api.get<Asset>(`/assets/${id}`),
  create: (payload: AssetCreatePayload) => api.post<Asset>('/assets', payload),
  update: (id: string, payload: AssetUpdatePayload) => api.patch<Asset>(`/assets/${id}`, payload),
  remove: (id: string) => api.delete<MessageResponse>(`/assets/${id}`),
}

export const scanApi = {
  trigger: (target: string, providers: string[]) =>
    api.post<ScanTriggerResponse>('/scans', { target, providers }),
  lookup: (target: string, provider: string) =>
    api.post<ProviderResult[]>('/scans/lookup', { target, provider }),
  list: (limit = 100, offset = 0) => api.get<Scan[]>('/scans', { params: { limit, offset } }),
  get: (id: string) => api.get<ScanDetail>(`/scans/${id}`),
}

export const threatApi = {
  list: (limit = 100, offset = 0) => api.get<ThreatEvent[]>('/threats', { params: { limit, offset } }),
  markRead: (id: string) => api.patch<MessageResponse>(`/threats/${id}/read`),
}

export const incidentApi = {
  list: (limit = 100, offset = 0) => api.get<Incident[]>('/incidents', { params: { limit, offset } }),
  get: (id: string) => api.get<IncidentDetail>(`/incidents/${id}`),
  create: (payload: IncidentCreatePayload) => api.post<Incident>('/incidents', payload),
  update: (id: string, payload: IncidentUpdatePayload) => api.patch<Incident>(`/incidents/${id}`, payload),
  addEvent: (id: string, action: string, note: string) =>
    api.post<IncidentEvent>(`/incidents/${id}/events`, { action, note }),
  resolve: (id: string) => api.post<Incident>(`/incidents/${id}/resolve`),
  remove: (id: string) => api.delete<MessageResponse>(`/incidents/${id}`),
}

export const userApi = {
  list: (limit = 100, offset = 0) => api.get<User[]>('/users', { params: { limit, offset } }),
  create: (payload: RegisterPayload) => api.post<User>('/users', payload),
  updateRole: (id: string, role: User['role']) => api.patch<User>(`/users/${id}/role`, { role }),
  updateActive: (id: string, isActive: boolean) => api.patch<User>(`/users/${id}/active`, { is_active: isActive }),
  audit: (limit = 100, offset = 0) => api.get<AuditLog[]>('/users/audit', { params: { limit, offset } }),
}

export const metricsApi = {
  dashboard: () => api.get<DashboardMetrics>('/metrics/dashboard'),
}

export const findingApi = {
  listByScan: async (scanId: string): Promise<Finding[]> => (await scanApi.get(scanId)).data.findings,
}
