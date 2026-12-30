import { useRef, useState } from 'react'
import SolutionFields from './SolutionFields'
import ConfirmSubmit from '../ConfirmSubmit'

const MIN = 20

// Edits a published community solution: the same text field with live
// preview used in Revisión, «Revertir a original», «Guardar» and «Cancelar».
// `onSave({ body, images })` sends it; its error (and the automatic checks) show here.
// With `confirm` (an author's edit, which goes to Revisión), «Guardar» first
// asks «¿Confirmas el envío?» and the text is locked until they answer.
export default function SolutionEditor({ initial, original, initialImages = [], originalImages = [], token, help, onSave, onCancel, confirm = false }) {
  const [body, setBody] = useState(initial)
  const [images, setImages] = useState(initialImages)
  const [uploading, setUploading] = useState(false)
  const sameImages = images.length === originalImages.length && images.every((entry, index) => entry.image === originalImages[index].image && entry.alt === originalImages[index].alt)
  const [state, setState] = useState({ busy: false, error: '', findings: [] })
  const [confirming, setConfirming] = useState(false)
  const saveRef = useRef(null)
  const update = (value) => {
    setBody(value)
    setState({ busy: false, error: '', findings: [] })
  }
  const send = async () => {
    setState({ busy: !confirm, error: '', findings: [] })
    try {
      await onSave({ body, images })
    } catch (error) {
      setState({ busy: false, error: error.message, findings: error.data?.findings || [] })
      throw error
    }
  }
  const save = () => {
    if (!confirm) { send().catch(() => {}); return }
    setState({ busy: false, error: '', findings: [] })
    setConfirming(true)
  }
  return (
    <div className="mt-3 flex min-w-0 flex-col gap-3 rounded-[14px] border-2 border-tp-ink bg-tp-surface p-4">
      <fieldset disabled={state.busy || confirming} className="tp-locked flex min-w-0 flex-col gap-3">
        <legend className="sr-only">Editar solución</legend>
        {help && <p className="text-sm leading-6 text-tp-ink">{help}</p>}
        <SolutionFields body={body} images={images} token={token} onBodyChange={update} onImagesChange={setImages} onUploading={setUploading} />
        {state.error && <p role="alert" className="rounded-xl bg-tp-orange-soft p-3 text-sm font-semibold">{state.error}</p>}
        {state.findings.length > 0 && (
          <ul className="flex flex-col gap-1.5" aria-label="Revisiones automáticas">
            {state.findings.map((finding) => <li key={`${finding.code}-${finding.message}`} className="rounded-[10px] bg-tp-orange-soft px-3 py-2 text-sm">{finding.message}</li>)}
          </ul>
        )}
        {!confirming && (
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" disabled={uploading || (body === original && sameImages)} onClick={() => { update(original); setImages(originalImages) }} className="tp-button bg-tp-surface px-3 text-sm font-bold disabled:opacity-50">Revertir a original</button>
            <button ref={saveRef} type="button" onClick={save} disabled={uploading || body.trim().length < MIN} className="tp-button bg-tp-mint px-4 text-sm font-bold text-tp-ink disabled:opacity-60">{state.busy ? 'Guardando…' : 'Guardar'}</button>
            <button type="button" onClick={onCancel} className="min-h-11 px-1 text-sm font-semibold text-tp-ink underline underline-offset-2">Cancelar</button>
          </div>
        )}
      </fieldset>
      {confirming && <ConfirmSubmit onConfirm={send} onCancel={() => setConfirming(false)} returnFocusRef={saveRef} />}
    </div>
  )
}
