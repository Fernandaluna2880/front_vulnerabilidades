import { KeyRound, RefreshCw, ShieldCheck, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { extractErrorMessage } from '../api/client'
import { userApi } from '../api/endpoints'
import { EmptyState } from '../components/EmptyState'
import { PageHeader } from '../components/PageHeader'
import { actionLabel, roleLabel } from '../lib/labels'
import type { AuditLog, RegisterPayload, Role, User } from '../types'

const emptyForm: RegisterPayload = {
  email: '',
  password: '',
  full_name: '',
  role: 'analyst',
}

const roles: Role[] = ['admin', 'analyst', 'viewer']

export function UsersRBACPage() {
  const [users, setUsers] = useState<User[]>([])
  const [audit, setAudit] = useState<AuditLog[]>([])
  const [form, setForm] = useState<RegisterPayload>(emptyForm)
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(() => {
    Promise.all([userApi.list(200, 0), userApi.audit(200, 0)])
      .then(([userResponse, auditResponse]) => {
        setUsers(userResponse.data)
        setAudit(auditResponse.data)
      })
      .catch((reason) => setError(extractErrorMessage(reason)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const create = async (event: FormEvent) => {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      const response = await userApi.create(form)
      setUsers((current) => [response.data, ...current])
      setForm(emptyForm)
      setCreating(false)
      setMessage('Usuario creado. Ya puede iniciar sesión con el rol asignado.')
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  const changeRole = async (user: User, role: Role) => {
    setError('')
    try {
      const response = await userApi.updateRole(user.id, role)
      setUsers((current) => current.map((item) => (item.id === user.id ? response.data : item)))
      load()
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  const toggleActive = async (user: User) => {
    setError('')
    try {
      const response = await userApi.updateActive(user.id, !user.is_active)
      setUsers((current) => current.map((item) => (item.id === user.id ? response.data : item)))
      load()
    } catch (reason) {
      setError(extractErrorMessage(reason))
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Usuarios y permisos"
        description="Gestiona quién tiene acceso y qué puede hacer. Cada cambio sensible queda registrado en la bitácora."
        actions={
          <>
            <button className="btn-secondary" onClick={load}>
              <RefreshCw className="h-4 w-4" /> Actualizar
            </button>
            <button className="btn-primary" onClick={() => setCreating(!creating)}>
              <UserPlus className="h-4 w-4" /> {creating ? 'Cerrar formulario' : 'Nuevo usuario'}
            </button>
          </>
        }
      />

      {creating && (
        <form onSubmit={create} className="card grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="label" htmlFor="new-name">Nombre completo</label>
            <input
              id="new-name"
              className="input"
              value={form.full_name}
              onChange={(event) => setForm({ ...form, full_name: event.target.value })}
              placeholder="ej. Ana López"
              required
              minLength={3}
            />
          </div>
          <div>
            <label className="label" htmlFor="new-email">Correo</label>
            <input
              id="new-email"
              type="email"
              className="input"
              value={form.email}
              onChange={(event) => setForm({ ...form, email: event.target.value })}
              placeholder="nombre@empresa.com"
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="new-password">Contraseña temporal</label>
            <input
              id="new-password"
              type="password"
              className="input"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
              minLength={12}
            />
            <p className="hint">Mínimo 12 caracteres, con mayúscula, minúscula, número y símbolo.</p>
          </div>
          <div>
            <label className="label" htmlFor="new-role">Rol</label>
            <select
              id="new-role"
              className="input"
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value as Role })}
            >
              {roles.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
            </select>
            <p className="hint">
              Administrador gestiona todo, analista trabaja casos y activos, lector solo consulta.
            </p>
          </div>
          <div className="md:col-span-2 xl:col-span-4 flex justify-end">
            <button type="submit" className="btn-primary">Crear usuario</button>
          </div>
        </form>
      )}

      {error && <p role="alert" className="rounded-lg bg-critical-500/10 px-4 py-3 text-xs text-critical-300">{error}</p>}
      {message && <p role="status" className="rounded-lg bg-sage-500/10 px-4 py-3 text-xs text-sage-300">{message}</p>}

      <div className="grid gap-5 xl:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="border-b border-white/10 px-6 py-4">
            <h2 className="font-display text-base font-medium text-slate-100">Cuentas · {users.length}</h2>
            <p className="mt-1 text-xs text-slate-500">Los cambios de rol están limitados al administrador.</p>
          </div>
          {users.length === 0 && !loading ? (
            <EmptyState compact icon={UserPlus} title="No hay usuarios" description="Crea la primera cuenta para dar acceso al equipo." />
          ) : (
            <div className="overflow-x-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Usuario</th>
                    <th>Rol</th>
                    <th>Verificación</th>
                    <th>Estado</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {users.map((user) => (
                    <tr key={user.id}>
                      <td>
                        <p className="font-medium text-slate-100">{user.full_name}</p>
                        <p className="text-[11px] text-slate-500">{user.email}</p>
                      </td>
                      <td>
                        <select
                          className="input !w-32 !py-1 text-xs"
                          value={user.role}
                          onChange={(event) => changeRole(user, event.target.value as Role)}
                          aria-label={`Rol de ${user.full_name}`}
                        >
                          {roles.map((role) => <option key={role} value={role}>{roleLabel(role)}</option>)}
                        </select>
                      </td>
                      <td>
                        <span className={`inline-flex items-center gap-1.5 text-xs ${user.mfa_enabled ? 'text-sage-300' : 'text-slate-500'}`}>
                          <KeyRound className="h-3.5 w-3.5" />
                          {user.mfa_enabled ? 'Activada' : 'Sin configurar'}
                        </span>
                      </td>
                      <td>
                        <span className={`text-xs ${user.is_active ? 'text-slate-300' : 'text-critical-300'}`}>
                          {user.is_active ? 'Activo' : 'Desactivado'}
                        </span>
                      </td>
                      <td>
                        <button className="btn-secondary !py-1 text-[11px]" onClick={() => toggleActive(user)}>
                          {user.is_active ? 'Desactivar' : 'Activar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-white/10 px-6 py-4">
            <h2 className="flex items-center gap-2 font-display text-base font-medium text-slate-100">
              <ShieldCheck className="h-4 w-4 text-slate-400" /> Bitácora de auditoría
            </h2>
            <p className="mt-1 text-xs text-slate-500">Acciones importantes registradas automáticamente</p>
          </div>
          {audit.length === 0 && !loading ? (
            <EmptyState compact icon={ShieldCheck} title="Sin eventos" description="Cuando ocurra una acción sensible, verás el registro aquí." />
          ) : (
            <div className="max-h-[520px] overflow-y-auto">
              <table className="table">
                <thead>
                  <tr>
                    <th>Acción</th>
                    <th>Recurso</th>
                    <th>Dirección IP</th>
                    <th>Fecha</th>
                  </tr>
                </thead>
                <tbody>
                  {audit.map((entry) => (
                    <tr key={entry.id}>
                      <td className="text-xs font-medium text-accent-300">{actionLabel(entry.action)}</td>
                      <td className="text-xs text-slate-400">{entry.resource_type}</td>
                      <td className="font-mono text-[11px] text-slate-500">{entry.ip}</td>
                      <td className="text-[11px] text-slate-500">{new Date(entry.created_at).toLocaleString('es-MX')}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
