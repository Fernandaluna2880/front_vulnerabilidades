import type { Role } from '../types'

const statusLabels: Record<string, string> = {
  active: 'Activo',
  monitoring: 'En monitoreo',
  inactive: 'Inactivo',
  open: 'Abierto',
  investigating: 'En investigación',
  contained: 'Contenido',
  resolved: 'Resuelto',
  closed: 'Cerrado',
  pending: 'Pendiente',
  queued: 'En cola',
  running: 'En curso',
  completed: 'Completado',
  failed: 'Fallido',
  sandbox: 'Simulación',
  'sandbox-fallback': 'Respaldo simulado',
  seed: 'Demostración',
  live: 'Datos reales',
}

const providerLabels: Record<string, string> = {
  leakcheck: 'LeakCheck',
  hibp: 'LeakCheck (legado)',
  shodan: 'Shodan',
  virustotal: 'VirusTotal',
  all: 'Todas las fuentes',
  'Sin datos': 'Sin datos',
}

const roleLabels: Record<Role, string> = {
  admin: 'Administrador',
  analyst: 'Analista',
  viewer: 'Lector',
}

const actionLabels: Record<string, string> = {
  comment: 'Comentario',
  assigned: 'Asignación',
  status_changed: 'Cambio de estado',
  escalated: 'Escalado',
  login: 'Inicio de sesión',
  login_failed: 'Inicio de sesión fallido',
  logout: 'Cierre de sesión',
  mfa_enabled: 'MFA activado',
  mfa_disabled: 'MFA desactivado',
  user_created: 'Usuario creado',
  role_changed: 'Rol actualizado',
  asset_created: 'Activo creado',
  asset_updated: 'Activo actualizado',
  asset_deleted: 'Activo eliminado',
  incident_created: 'Incidente creado',
  incident_updated: 'Incidente actualizado',
  incident_resolved: 'Incidente resuelto',
}

export const statusLabel = (value: string): string => statusLabels[value] ?? value
export const roleLabel = (value: Role): string => roleLabels[value] ?? value
export const actionLabel = (value: string): string => actionLabels[value] ?? value
export const providerLabel = (value: string): string => providerLabels[value] ?? value
