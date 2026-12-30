import { useId, useRef, useState } from 'react'
import { ALT_MAX, IMAGES_PER_PROBLEM, imageSrc, uploadImage } from '../../lib/images'
import { hasLoneDollar } from '../../lib/mathAlt'
import MathText from '../math/MathText'
import StepNumber from '../submissions/StepNumber'

// Add, describe, replace, reorder or remove a problem's pictures.
// `value` is [{ image, alt, placement }]. `allowSolution` (editors and admins)
// lets a picture go inside the solution instead of under the statement.
// `step` shows the numbered circle of «Proponer un problema».
export default function ImagesField({ value, onChange, token, allowSolution = false, step = null, onUploading, placement = 'statement', otherImageCount = 0, disabled = false }) {
  const id = useId()
  const fileInput = useRef(null)
  const replaceIndex = useRef(null)
  const [state, setState] = useState({ busy: false, error: null })
  const full = value.length + otherImageCount >= IMAGES_PER_PROBLEM

  const pick = (index = null) => {
    replaceIndex.current = index
    fileInput.current?.click()
  }
  const onFile = async (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    onUploading?.(true)
    setState({ busy: true, error: null })
    try {
      const uploaded = await uploadImage(file, token)
      const index = replaceIndex.current
      if (index === null) onChange([...value, { image: uploaded._id, alt: '', placement }])
      else onChange(value.map((entry, i) => (i === index ? { ...entry, image: uploaded._id } : entry)))
      setState({ busy: false, error: null })
    } catch (error) {
      setState({ busy: false, error: error.message })
    } finally {
      onUploading?.(false)
    }
  }
  const update = (index, patch) => onChange(value.map((entry, i) => (i === index ? { ...entry, ...patch } : entry)))
  const move = (index, step) => {
    const next = [...value]
    const [entry] = next.splice(index, 1)
    next.splice(index + step, 0, entry)
    onChange(next)
  }

  return (
    <fieldset disabled={disabled || state.busy} className="flex min-w-0 flex-col gap-3 text-tp-ink">
      <div>
        <p className="flex items-center gap-2 text-sm font-bold text-tp-ink">{step && <StepNumber n={step} />}Imágenes <span className="font-semibold text-tp-ink">(opcional)</span></p>
        <p id={`${id}-ayuda`} className="mt-1 text-sm text-tp-ink">Hasta {IMAGES_PER_PROBLEM} imágenes PNG, JPG o WebP, de máximo 5 MB cada una. Añade una descripción para quien no pueda verlas.</p>
      </div>
      <input ref={fileInput} type="file" accept="image/png,image/jpeg,image/webp" onChange={onFile} className="sr-only" tabIndex={-1} aria-hidden="true" />
      {value.length > 0 && (
        <ol className="flex flex-col gap-3">
          {value.map((entry, index) => (
            <li key={entry.image} className="tp-card-quiet flex flex-col gap-3 bg-tp-surface p-3 sm:flex-row">
              <img src={imageSrc(entry.image)} alt="" className="h-28 w-full shrink-0 rounded-[10px] border-2 border-tp-ink bg-tp-paper object-contain sm:w-40" />
              <div className="flex min-w-0 flex-1 flex-col gap-2">
                <label htmlFor={`${id}-alt-${index}`} className="text-sm font-bold">Descripción de la imagen {index + 1}</label>
                <textarea id={`${id}-alt-${index}`} value={entry.alt} onChange={(event) => update(index, { alt: event.target.value })} rows={2} maxLength={ALT_MAX} required aria-describedby={`${id}-ayuda`} placeholder="Usa $...$ para LaTeX, por ejemplo $x^2+1$." className="tp-input text-sm" />
                {entry.alt.trim() && (
                  <div className="rounded-[10px] border-2 border-dashed border-tp-rule bg-tp-paper px-3 py-2">
                    <p className="mb-1 text-xs font-bold uppercase tracking-[0.12em] text-tp-ink">Vista previa</p>
                    <MathText text={entry.alt} className="break-words text-sm leading-6 text-tp-ink" />
                    {hasLoneDollar(entry.alt) && <p className="mt-1 text-sm font-semibold text-tp-ink">Hay un signo $ sin cerrar. Cada fórmula va entre $…$.</p>}
                  </div>
                )}
                {allowSolution && (
                  <label className="text-sm font-semibold">
                    Dónde se muestra
                    <select value={entry.placement || 'statement'} onChange={(event) => update(index, { placement: event.target.value })} className="tp-input mt-1 font-normal">
                      <option value="statement">Debajo del enunciado</option>
                      <option value="solution">Dentro de la solución</option>
                    </select>
                  </label>
                )}
                <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold">
                  <button type="button" onClick={() => pick(index)} disabled={state.busy} className="min-h-11 text-tp-ink underline underline-offset-2">Reemplazar</button>
                  {index > 0 && <button type="button" onClick={() => move(index, -1)} className="min-h-11 underline underline-offset-2">Subir</button>}
                  {index < value.length - 1 && <button type="button" onClick={() => move(index, 1)} className="min-h-11 underline underline-offset-2">Bajar</button>}
                  <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))} className="min-h-11 text-tp-ink underline underline-offset-2">Quitar</button>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
      <div>
        <button type="button" onClick={() => pick(null)} disabled={state.busy || full} className="tp-button bg-tp-surface px-4 text-sm font-bold disabled:opacity-60">
          {state.busy ? 'Subiendo…' : full ? `Ya hay ${IMAGES_PER_PROBLEM} imágenes` : 'Agregar imagen'}
        </button>
      </div>
      {state.error && <p role="alert" className="text-sm font-semibold text-tp-ink">{state.error}</p>}
    </fieldset>
  )
}
