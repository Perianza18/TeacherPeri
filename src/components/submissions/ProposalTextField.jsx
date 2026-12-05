import { useId, useRef } from 'react'
import MathText from '../math/MathText'

export default function ProposalTextField({ label, step, value, onChange, solution = false, rows = solution ? 6 : 8 }) {
  const id = useId()
  const ref = useRef(null)
  const insertMath = () => {
    const input = ref.current
    const start = input.selectionStart
    const end = input.selectionEnd
    onChange(value.slice(0, start) + '$' + value.slice(start, end) + '$' + value.slice(end))
    requestAnimationFrame(() => {
      input.focus()
      const caret = start === end ? start + 1 : end + 2
      input.setSelectionRange(caret, caret)
    })
  }
  return <div className="flex min-w-0 flex-col gap-2">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <label htmlFor={id} className="flex items-center gap-2 text-sm font-bold">{step}{label}</label>
      <button type="button" onClick={insertMath} className="min-h-11 rounded-[10px] border-2 border-tp-ink bg-tp-violet-soft px-3 text-sm font-bold">$ LaTeX</button>
    </div>
    <textarea id={id} ref={ref} value={value} onChange={(event) => onChange(event.target.value)} rows={rows}
      maxLength={solution ? 20000 : 5000} required={!solution} placeholder="Usa $...$ para LaTeX, por ejemplo $x^2+1$." className="tp-input leading-7" />
    {value.trim() && <div className="overflow-x-auto rounded-[10px] border-2 border-dashed border-tp-rule bg-tp-surface px-4 py-3">
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-tp-ink">Vista previa</p>
      <MathText text={value} className="tp-reading-text whitespace-pre-wrap break-words leading-7" />
    </div>}
  </div>
}
