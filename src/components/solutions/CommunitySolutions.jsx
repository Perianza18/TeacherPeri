import { useEffect, useId, useRef, useState } from 'react'
import MathText from '../math/MathText'
import AutorChip from '../profile/AutorChip'
import SolutionEditor from './SolutionEditor'
import ConfirmSubmit from '../ConfirmSubmit'
import { apiFetch } from '../../lib/api'
import { POINTS } from '../../lib/frames'
import { isAtLeast } from '../../lib/roles'
import { longDate } from '../../lib/profile'
import { useAuth } from '../../context/useAuth'

const ACTION = 'inline-flex min-h-11 items-center px-1 text-sm font-semibold text-tp-ink-muted hover:text-tp-ink hover:underline'

const MIN = 20
const MAX = 20000

// «Proponer una solución»: the text with a live preview of its formulas. It
// goes to Revisión; nothing is public until the team accepts it.
function ProposeForm({ problemId, token, onSent, onCancel }) {
  const id = useId()
  const [body, setBody] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState(null)
  const submitRef = useRef(null)

  // «Enviar solución» only opens the confirmation step; «Confirmar envío» sends.
  const submit = (event) => {
    event.preventDefault()
    setError(null)
    setConfirming(true)
  }

  const send = async () => {
    setError(null)
    try {
      await apiFetch('/api/solutions', { method: 'POST', token, body: { problemId, body } })
      onSent()
    } catch (err) {
      setError(err.message)
      throw err
    }
  }

  return (
    <form onSubmit={submit} className="tp-card-quiet flex flex-col gap-3 bg-tp-surface p-4 sm:p-5">
      <fieldset disabled={confirming} className="tp-locked flex min-w-0 flex-col gap-3">
        <label htmlFor={`${id}-body`} className="font-bold text-tp-ink">Tu solución</label>
        <p id={`${id}-help`} className="-mt-2 text-sm leading-6 text-tp-ink-muted">Explica cada paso, no solo la respuesta. Escribe fórmulas entre signos de dólar: <code>$x^2+1$</code>. La revisaremos y, si la aceptamos, se publicará con tu nombre.</p>
        <textarea
          id={`${id}-body`}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          rows={7}
          maxLength={MAX}
          required
          aria-describedby={`${id}-help`}
          placeholder="Por ejemplo: Como hay 3 colores y 4 calcetines, por el principio de casillas dos son del mismo color…"
          className="tp-input font-reading leading-7"
        />
        {body.trim() && (
          <div className="rounded-[12px] border-2 border-dashed border-tp-rule p-3.5">
            <p className="text-xs font-black uppercase tracking-[0.12em] text-tp-ink-muted">Vista previa</p>
            <MathText text={body} className="tp-reading-text mt-2 whitespace-pre-wrap leading-8" />
          </div>
        )}
      </fieldset>
      {error && <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>}
      {confirming
        ? <ConfirmSubmit onConfirm={send} onCancel={() => setConfirming(false)} returnFocusRef={submitRef} />
        : (
          <div className="flex flex-wrap items-center gap-3">
            <button ref={submitRef} type="submit" disabled={body.trim().length < MIN} className="tp-button bg-tp-ink px-4 font-bold text-white disabled:opacity-60">Enviar solución</button>
            <button type="button" onClick={onCancel} className="min-h-11 px-1 font-semibold text-tp-ink-muted underline underline-offset-2">Cancelar</button>
          </div>
        )}
    </form>
  )
}

// «Eliminar» on a published solution. Its author only confirms; an editor or
// admin deleting someone else's writes a reason the author will read
// (Panel › Edición › Soluciones uses it too).
export function DeleteSolution({ own, onDelete, onCancel }) {
  const id = useId()
  const [reason, setReason] = useState('')
  const [state, setState] = useState({ busy: false, error: '' })
  const submit = async (event) => {
    event.preventDefault()
    setState({ busy: true, error: '' })
    try {
      await onDelete(own ? undefined : reason)
    } catch (error) {
      setState({ busy: false, error: error.message })
    }
  }
  return (
    <form onSubmit={submit} className="mt-2 flex flex-col gap-2 rounded-[10px] border-2 border-tp-ink bg-tp-orange-soft p-3">
      <p className="text-sm font-bold text-tp-ink">{own ? '¿Eliminar tu solución? Se quitará de esta página y dejará de contar para tus puntos.' : '¿Eliminar esta solución? Se quitará de esta página y la persona autora recibirá el motivo.'}</p>
      {!own && (
        <label htmlFor={`${id}-motivo`} className="flex flex-col gap-1 text-sm font-semibold text-tp-ink">Motivo
          <textarea id={`${id}-motivo`} value={reason} onChange={(event) => setReason(event.target.value)} maxLength={1000} rows={2} required className="tp-input font-normal" />
        </label>
      )}
      {state.error && <p role="alert" className="text-sm font-semibold">{state.error}</p>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" onClick={onCancel} className="min-h-11 px-2 text-sm font-semibold text-tp-ink-muted underline underline-offset-2">Cancelar</button>
        <button type="submit" disabled={state.busy || (!own && reason.trim().length < 5)} className="tp-button bg-tp-ink px-4 text-sm font-bold text-white disabled:opacity-50">{state.busy ? 'Eliminando…' : 'Sí, eliminar'}</button>
      </div>
    </form>
  )
}

// One accepted solution. Its author proposes a change that goes to Revisión
// («Editar mi solución») or deletes it («Eliminar»); an editor or admin who
// wrote it changes it at once. Other people's solutions are fixed from
// Panel › Edición › Soluciones, so this page looks the same for everyone.
function SolutionItem({ item, token, isEditor, onChanged }) {
  const author = item.author
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [notice, setNotice] = useState('')
  const remove = async (reason) => {
    await apiFetch(`/api/solutions/${item.id}`, { method: 'DELETE', token, body: reason ? { reason } : {} })
    setDeleting(false)
    onChanged()
  }
  const ownEdit = item.mine && !isEditor
  const save = async (body) => {
    if (ownEdit) await apiFetch(`/api/solutions/${item.id}/edit`, { method: 'POST', token, body: { body } })
    else await apiFetch(`/api/solutions/${item.id}`, { method: 'PUT', token, body: { body } })
    setEditing(false)
    setNotice(ownEdit ? 'Guardamos tu edición. La revisaremos; mientras tanto se muestra la versión publicada.' : 'Cambios publicados.')
    onChanged()
  }
  return (
    <li className="border-t-2 border-dashed border-tp-rule py-5 first:border-t-0 first:pt-1 last:pb-1">
      {author ? <AutorChip author={author} label="Solución de" /> : <span>Solución de una cuenta eliminada</span>}
      <MathText text={item.body} className="tp-reading-text mt-3 whitespace-pre-wrap leading-8" />
      {item.edited && <p className="mt-2 text-sm text-tp-ink-muted">Editado el {longDate(item.edited.at)}</p>}
      {item.pendingEdit && <p className="mt-2 text-sm text-tp-ink-muted"><span className="tp-pill mr-2 bg-tp-yellow-soft text-xs text-tp-ink">En revisión</span>Tu edición está en revisión; mientras tanto se muestra esta versión.</p>}
      {item.mine && !editing && !deleting && (
        <div className="mt-1 flex flex-wrap gap-x-3">
          <button type="button" className={ACTION} onClick={() => { setNotice(''); setEditing(true) }}>{ownEdit ? 'Editar mi solución' : 'Editar'}</button>
          <button type="button" className={ACTION} onClick={() => { setNotice(''); setDeleting(true) }}>Eliminar</button>
        </div>
      )}
      {deleting && <DeleteSolution own={Boolean(item.mine)} onDelete={remove} onCancel={() => setDeleting(false)} />}
      {notice && <p role="status" className="mt-1 text-sm font-semibold text-tp-ink">{notice}</p>}
      {editing && (
        <SolutionEditor
          initial={ownEdit ? item.pendingEdit?.body ?? item.body : item.body}
          original={item.body}
          help={ownEdit
            ? `Tu cambio irá a revisión; la versión publicada se queda hasta que lo aprobemos.${item.pendingEdit ? ' Al guardar reemplazas la edición que ya está en revisión.' : ''}`
            : 'Tu cambio se publica al momento.'}
          onSave={save}
          onCancel={() => setEditing(false)}
          confirm={ownEdit}
        />
      )}
    </li>
  )
}

// Under the official solution: the community's accepted solutions (closed
// until opened, so nobody reads one by accident) and «Proponer una solución».
export default function CommunitySolutions({ problemId }) {
  const { auth, abrirModal } = useAuth()
  const [result, setResult] = useState({ id: null, items: [] })
  const [mode, setMode] = useState('idle') // idle | writing | sent
  const [round, setRound] = useState(0)
  const token = auth?.token
  const isEditor = Boolean(auth) && isAtLeast(auth.user?.role, 'editor')

  // With a session, the author also learns whether their edit is in review.
  useEffect(() => {
    let active = true
    apiFetch(`/api/solutions/problem/${problemId}`, { token })
      .then((data) => { if (active) setResult({ id: problemId, items: Array.isArray(data?.items) ? data.items : [] }) })
      .catch(() => { if (active) setResult({ id: problemId, items: [] }) })
    return () => { active = false }
  }, [problemId, token, round])

  const items = result.id === problemId ? result.items : []
  const start = () => {
    if (!auth) { abrirModal(); return }
    setMode('writing')
  }

  return (
    <section aria-labelledby="soluciones-comunidad" className="flex flex-col gap-4">
      {items.length > 0 && (
        <details className="group rounded-[14px] border-2 border-tp-ink bg-tp-surface">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 px-5 py-3.5 font-bold [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full border-2 border-tp-ink bg-tp-violet-soft text-sm font-extrabold">{items.length}</span>
            <span id="soluciones-comunidad" className="min-w-0 flex-1">Soluciones de la comunidad</span>
            <span aria-hidden="true" className="text-xl transition-transform group-open:rotate-45">+</span>
          </summary>
          <ul className="border-t-2 border-dashed border-tp-rule px-5 pb-4 pt-4">
            {items.map((item) => <SolutionItem key={item.id} item={item} token={token} isEditor={isEditor} onChanged={() => setRound((n) => n + 1)} />)}
          </ul>
        </details>
      )}
      {items.length === 0 && <h2 id="soluciones-comunidad" className="sr-only">Soluciones de la comunidad</h2>}
      {mode === 'writing'
        ? <ProposeForm problemId={problemId} token={token} onCancel={() => setMode('idle')} onSent={() => setMode('sent')} />
        : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-[14px] border-2 border-dashed border-tp-rule px-5 py-4">
            <p className="min-w-0 flex-1 text-[15px] leading-6 text-tp-ink-soft">
              {mode === 'sent'
                ? <span role="status">¡Gracias! Revisaremos tu solución. Si la aceptamos, se publicará con tu nombre y ganarás {POINTS.solutions} puntos.</span>
                : <>¿Lo resolviste de otra forma? Comparte tu solución: si la aceptamos, sale con tu nombre y ganas <span className="font-bold text-tp-ink">{POINTS.solutions} puntos</span>.</>}
            </p>
            {mode !== 'sent' && <button type="button" onClick={start} className="tp-button bg-tp-violet-soft px-4 text-sm font-bold text-tp-ink">Proponer una solución</button>}
          </div>
        )}
    </section>
  )
}
