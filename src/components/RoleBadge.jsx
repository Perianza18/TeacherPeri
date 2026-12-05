import { roleLabel } from '../lib/roles'

// Insignia de rol junto al nombre (comentarios, menú de cuenta). Las cuentas
// con rol `user` no muestran nada.
export default function RoleBadge({ role, className = '' }) {
  const label = roleLabel(role)
  if (!label) return null
  return (
    <span className={`tp-pill shrink-0 bg-tp-violet-soft text-xs text-tp-ink ${className}`}>
      {label}
    </span>
  )
}
