import { useState } from 'react'
import ProposalTextField from '../submissions/ProposalTextField'

const MIN = 20

// Edits a published community solution: the same text field with live
// preview used in Revisión, «Revertir a original», «Guardar» and «Cancelar».
// `onSave(body)` sends it; its error (and the automatic checks) show here.
export default function SolutionEditor({ initial, original, help, onSave, onCancel }) {
  const [body, setBody] = useState(initial)
  const [state, setState] = useState({ busy: false, error: '', findings: [] })
  const update = (value) => {
    setBody(value)
    setState({ busy: false, error: '', findings: [] })
  }
  const save = async () => {
    setState({ busy: true, error: '', findings: [] })
    try {
      await onSave(body)
    } catch (error) {
      setState({ busy: false, error: error.message, findings: error.data?.findings || [] })
    }
  }
  return (
    <fieldset disabled={state.busy} className="mt-3 flex min-w-0 flex-col gap-3 rounded-[14px] border-2 border-tp-ink bg-tp-surface p-4">
      <legend className="sr-only">Editar solución</legend>
      {help && <p className="text-sm leading-6 text-tp-ink-muted">{help}</p>}
      <ProposalTextField solution label="Solución" value={body} onChange={update} />
      {state.error && <p role="alert" className="rounded-xl bg-tp-orange-soft p-3 text-sm font-semibold">{state.error}</p>}
      {state.findings.length > 0 && (
        <ul className="flex flex-col gap-1.5" aria-label="Revisiones automáticas">
          {state.findings.map((finding) => <li key={`${finding.code}-${finding.message}`} className="rounded-[10px] bg-tp-orange-soft px-3 py-2 text-sm">{finding.message}</li>)}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={body === original} onClick={() => update(original)} className="tp-button bg-tp-surface px-3 text-sm font-bold disabled:opacity-50">Revertir a original</button>
        <button type="button" onClick={save} disabled={body.trim().length < MIN} className="tp-button bg-tp-violet px-4 text-sm font-bold text-white disabled:opacity-60">{state.busy ? 'Guardando…' : 'Guardar'}</button>
        <button type="button" onClick={onCancel} className="min-h-11 px-1 text-sm font-semibold text-tp-ink-muted underline underline-offset-2">Cancelar</button>
      </div>
    </fieldset>
  )
}
