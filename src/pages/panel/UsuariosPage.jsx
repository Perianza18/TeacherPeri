import { useDeferredValue, useId, useState } from 'react'
import PanelShell, { LoadState } from '../../components/panel/PanelShell'
import { apiFetch } from '../../lib/api'
import { ROLE_NAMES, useApiData } from '../../lib/panel'

const ROLE_TONES = { user: 'bg-tp-surface', editor: 'bg-tp-violet-soft', admin: 'bg-tp-yellow' }
const ROLE_ACTIONS = {
  user: [{ role: 'editor', label: 'Nombrar Editor' }],
  editor: [{ role: 'admin', label: 'Nombrar Admin' }, { role: 'user', label: 'Pasar a Usuario' }],
  admin: [{ role: 'editor', label: 'Pasar a Editor' }],
}

function UserRow({ user, me, token, onChanged }) {
  const own = String(user._id) === String(me)
  const [confirm, setConfirm] = useState(null)
  const [state, setState] = useState({ busy: false, error: null })
  const [rankingChange, setRankingChange] = useState(null)
  const included = rankingChange?.user === user ? rankingChange.included : user.teamRankingIncluded !== false
  const change = async (field, body) => {
    if (field === 'ranking') setRankingChange({ user, included: body.included })
    setState({ busy: true, error: null })
    try {
      await apiFetch(`/api/users/${user._id}/${field}`, { method: 'PUT', token, body })
      setConfirm(null)
      onChanged()
      setState({ busy: false, error: null })
    } catch (error) {
      if (field === 'ranking') setRankingChange(null)
      setState({ busy: false, error: error.message })
    }
  }

  return (
    <li className="tp-card-soft flex flex-col gap-3 bg-tp-surface p-4 text-tp-ink lg:flex-row lg:items-center lg:justify-between sm:p-5">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 font-bold">
          <span className="min-w-0 truncate">@{user.username}</span>
          <span className={`tp-pill text-xs ${ROLE_TONES[user.role]}`}>{ROLE_NAMES[user.role]}</span>
          {own && <span className="text-xs font-semibold">(tú)</span>}
        </p>
        <p className="truncate text-sm">{user.email}</p>
      </div>
      <div className="flex flex-col items-start gap-2 lg:items-end">
        {user.role !== 'user' && (
          <label className="inline-flex min-h-11 items-center gap-2 text-sm font-bold">
            <input type="checkbox" aria-label={`Aparece en el ranking: @${user.username}`} checked={included} disabled={state.busy} onChange={(event) => change('ranking', { included: event.target.checked })} className="size-5 accent-tp-violet" />
            Aparece en el ranking
          </label>
        )}
        {!own && (confirm
          ? (
            <span role="group" aria-label="Confirmar cambio de rol" className="flex flex-wrap items-center gap-2">
              <span className="text-sm font-semibold">¿{confirm.label} a @{user.username}?</span>
              <button type="button" disabled={state.busy} onClick={() => change('role', { role: confirm.role })} className="tp-button bg-tp-mint px-3 text-sm font-bold">Sí</button>
              <button type="button" disabled={state.busy} onClick={() => setConfirm(null)} className="min-h-11 px-1 text-sm font-semibold underline">Cancelar</button>
            </span>
          )
          : (
            <div className="flex flex-wrap gap-2">
              {ROLE_ACTIONS[user.role].map((action) => <button key={action.role} type="button" disabled={state.busy} onClick={() => setConfirm(action)} className="tp-button bg-tp-surface px-4 text-sm font-bold">{action.label}</button>)}
            </div>
          ))}
        {state.error && <p role="alert" className="text-sm font-semibold">{state.error}</p>}
      </div>
    </li>
  )
}

export default function UsuariosPage() {
  return (
    <PanelShell title="Usuarios" minimum="admin">
      {(auth) => <Usuarios token={auth.token} me={auth.user.id} />}
    </PanelShell>
  )
}

function Usuarios({ token, me }) {
  const id = useId()
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('')
  const q = useDeferredValue(query.trim())
  const params = new URLSearchParams()
  if (q) params.set('q', q)
  if (role) params.set('role', role)
  const users = useApiData(`/api/users${params.size ? `?${params}` : ''}`, token)
  const { items, total } = users.data ?? {}
  return (
    <div className="flex max-w-[840px] flex-col gap-5 text-tp-ink">
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <label htmlFor={id} className="flex flex-col gap-2 text-sm font-bold">
          Buscar por usuario o correo
          <input id={id} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Por ejemplo: ana" autoComplete="off" className="tp-input font-normal" />
        </label>
        <label className="flex flex-col gap-2 text-sm font-bold">
          Rol
          <select value={role} onChange={(event) => setRole(event.target.value)} className="tp-input font-normal">
            <option value="">Todos</option>
            {Object.entries(ROLE_NAMES).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
      {total !== undefined && <p role="status" className="text-sm font-bold">{total} {total === 1 ? 'persona' : 'personas'}</p>}
      <LoadState loading={users.loading && !users.data} error={users.error} empty={total === 0} emptyText="No hay cuentas que coincidan." />
      {items?.length > 0 && <ul className="flex flex-col gap-3">{items.map((user) => <UserRow key={user._id} user={user} me={me} token={token} onChanged={users.reload} />)}</ul>}
      {total > items?.length && <p className="text-sm">Se muestran las 100 cuentas más recientes. Busca para encontrar otras.</p>}
    </div>
  )
}
