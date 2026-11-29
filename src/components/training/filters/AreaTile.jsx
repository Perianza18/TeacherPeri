export default function AreaTile({ entry, active, onClick }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} className={`flex min-h-[64px] items-center gap-3 rounded-[12px] border-2 border-tp-ink px-3 py-2.5 text-left transition-transform ${active ? `${entry.color} -translate-y-0.5 shadow-[4px_4px_0_var(--tp-ink)]` : 'bg-tp-surface hover:-translate-y-0.5 hover:shadow-[3px_3px_0_var(--tp-ink)]'}`}>
      <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-lg border-2 border-tp-ink bg-tp-surface text-sm font-extrabold ${active ? '' : entry.color}`}>{entry.glyph}</span>
      <span className="min-w-0">
        <span className="block font-display text-[16px] font-extrabold leading-tight">{entry.name}</span>
        {entry.count != null && <span className="text-xs font-semibold text-tp-ink-muted">{entry.count === 1 ? '1 resultado' : `${entry.count} resultados`}</span>}
      </span>
    </button>
  )
}
