import { KeyRound, RefreshCw, ShieldCheck, UserPlus } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { extractErrorMessage } from '../api/client'
import { userApi } from '../api/endpoints'
import type { AuditLog, RegisterPayload, Role, User } from '../types'

const emptyForm: RegisterPayload = {
  email: '',
  password: '',
  full_name: '',
  role: 'analyst',
}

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
      setMessage('Usuario creado con contraseña Argon2id y acceso RBAC asignado.')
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
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-cyan-400">Control de acceso</p>
          <h2 className="mt-1 text-2xl font-bold text-white">Usuarios y RBAC</h2>
          <p className="mt-1 text-sm text-slate-500">Administración de cuentas, roles y bitácora de auditoría</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary" onClick={load}><RefreshCw className="h-4 w-4" /> Actualizar</button>
          <button className="btn-primary" onClick={() => setCreating(!creating)}>
            <UserPlus className="h-4 w-4" /> {creating ? 'Ocultar' : 'Nuevo usuario'}
          </button>
        </div>
      </div>

      {creating && (
        <form onSubmit={create} className="card grid gap-4 p-6 md:grid-cols-2 xl:grid-cols-4">
          <div>
            <label className="label" htmlFor="new-name">Nombre completo</label>
            <input
              id="new-name"
              className="input"
              value={form.full_name}
              onChange={(event) => setForm({ ...form, full_name: event.target.value })}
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
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="new-password">Contraseña</label>
            <input
              id="new-password"
              type="password"
              className="input"
              value={form.password}
              onChange={(event) => setForm({ ...form, password: event.target.value })}
              required
              minLength={12}
            />
            <p className="mt-1 text-[10px] text-slate-500">Mínimo 12 caracteres, mayúscula, minúscula, número y símbolo.</p>
          </div>
          <div>
            <label className="label" htmlFor="new-role">Rol</label>
            <select
              id="new-role"
              className="input"
              value={form.role}
              onChange={(event) => setForm({ ...form, role: event.target.value as Role })}
            >
              <option value="admin">admin</option>
              <option value="analyst">analyst</option>
              <option value="viewer">viewer</option>
            </select>
          </div>
          <div className="md:col-span-2 xl:col-span-4">
            <button type="submit" className="btn-primary">Crear usuario</button>
          </div>
        </form>
      )}

      {error && <p className="rounded-xl bg-rose-500/10 px-4 py-3 text-xs text-rose-300">{error}</p>}
      {message && <p className="rounded-xl bg-emerald-500/10 px-4 py-3 text-xs text-emerald-300">{message}</p>}

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card overflow-hidden">
          <div className="border-b border-white/10 px-6 py-4">
            <h3 className="text-sm font-semibold text-white">Cuentas ({users.length})</h3>
            <p className="text-xs text-slate-500">Cambios protegidos por permiso admin</p>
          </div>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Rol</th>
                  <th>MFA</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <p className="font-semibold text-slate-100">{user.full_name}</p>
                      <p className="text-[11px] text-slate-500">{user.email}</p>
                    </td>
                    <td>
                      <select
                        className="input !w-28 !py-1 text-xs"
                        value={user.role}
                        onChange={(event) => changeRole(user, event.target.value as Role)}
                      >
                        <option value="admin">admin</option>
                        <option value="analyst">analyst</option>
                        <option value="viewer">viewer</option>
                      </select>
                    </td>
                    <td>
                      <span className={`badge ${user.mfa_enabled ? 'bg-emerald-500/10 text-emerald-300' : 'bg-amber-500/10 text-amber-300'}`}>
                        <KeyRound className="h-3 w-3" />
                        {user.mfa_enabled ? 'activo' : 'inactivo'}
                      </span>
                    </td>
                    <td>
                      <span className={`badge ${user.is_active ? 'bg-cyan-500/10 text-cyan-300' : 'bg-rose-500/10 text-rose-300'}`}>
                        {user.is_active ? 'activo' : 'bloqueado'}
                      </span>
                    </td>
                    <td>
                      <button className="btn-secondary !py-1 text-[11px]" onClick={() => toggleActive(user)}>
                        {user.is_active ? 'Desactivar' : 'Activar'}
                      </button>
                    </td>
                  </tr>
                ))}
                {users.length === 0 && !loading && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-xs text-slate-500">Sin usuarios.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-white/10 px-6 py-4">
            <h3 className="flex items-center gap-2 text-sm font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-cyan-400" /> Bitácora de auditoría
            </h3>
            <p className="text-xs text-slate-500">Acciones sensibles registradas por el backend</p>
          </div>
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
                    <td className="font-mono text-[11px] text-cyan-300">{entry.action}</td>
                    <td className="text-xs text-slate-400">{entry.resource_type}</td>
                    <td className="font-mono text-[11px] text-slate-500">{entry.ip}</td>
                    <td className="text-[11px] text-slate-500">{new Date(entry.created_at).toLocaleString('es-MX')}</td>
                  </tr>
                ))}
                {audit.length === 0 && !loading && (
                  <tr>
                    <td colSpan={4} className="py-10 text-center text-xs text-slate-500">Sin eventos de auditoría.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
