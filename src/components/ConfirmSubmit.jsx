import { useEffect, useId, useRef, useState } from 'react'

// The last step before something goes to Revisión: the form's own submit
// button opens this step (the parent locks its fields meanwhile), and only
// «Confirmar envío» calls `onConfirm`, the form's existing send. `onConfirm`
// shows its own error and throws; the step then stays open to try again.
// «Seguir editando» or Escape call `onCancel`, and focus goes back to
// `returnFocusRef` (the form's submit button).
export default function ConfirmSubmit({ onConfirm, onCancel, returnFocusRef }) {
  const id = useId()
  const boxRef = useRef(null)
  const confirmRef = useRef(null)
  const busyRef = useRef(false) // a second click can arrive before the re-render
  const [sending, setSending] = useState(false)

  useEffect(() => { confirmRef.current?.focus() }, [])

  const cancel = () => {
    if (busyRef.current) return
    onCancel()
    // The submit button comes back on the parent's next render.
    requestAnimationFrame(() => returnFocusRef?.current?.focus())
  }
  const cancelRef = useRef(cancel)
  useEffect(() => { cancelRef.current = cancel })

  // Escape works from the step itself or when nothing else has focus (the
  // locked fields can't take it), but not from another form on the page.
  useEffect(() => {
    const onKey = (event) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return
      const active = document.activeElement
      if (active && active !== document.body && !boxRef.current?.contains(active)) return
      event.preventDefault()
      cancelRef.current()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  const confirm = async () => {
    if (busyRef.current) return
    busyRef.current = true
    setSending(true)
    try {
      await onConfirm()
    } catch {
      // The form already shows its error message.
      if (!confirmRef.current) return
      busyRef.current = false
      setSending(false)
      requestAnimationFrame(() => confirmRef.current?.focus())
    }
  }

  return (
    <div ref={boxRef} role="group" aria-labelledby={`${id}-q`} className="tp-card-quiet flex flex-col gap-3 bg-tp-surface p-4">
      <p id={`${id}-q`} className="text-[15px] font-semibold leading-6 text-tp-ink">¿Confirmas el envío? Lo revisará el equipo antes de publicarse.</p>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button ref={confirmRef} type="button" onClick={confirm} disabled={sending} aria-describedby={`${id}-q`} className="tp-button bg-tp-violet px-5 font-bold text-white disabled:opacity-60">
          {sending ? 'Enviando…' : 'Confirmar envío'}
        </button>
        <button type="button" onClick={cancel} disabled={sending} className="tp-button bg-tp-surface px-5 font-bold text-tp-ink disabled:opacity-60">Seguir editando</button>
      </div>
    </div>
  )
}
