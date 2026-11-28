import { useId } from 'react'
import { folderPathNames } from '../../../lib/submissions'
import { countLabel, matchingTopics, pathOf } from './areaTree'

// «Palabras clave»: one search box. The server ignores accents and capitals,
// and also looks in subtema names and their other names. While typing,
// matching áreas and subtemas appear as shortcuts to that branch of the tree;
// with no match, the closest ones appear as «¿Quisiste decir…?».
export function KeywordSearch({ value, onChange, tree, onPick, label = 'Palabras clave', className = '' }) {
  const id = useId()
  const { matches, didYouMean } = matchingTopics(tree, value)
  const shortcuts = matches.length ? matches : didYouMean
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-bold text-tp-ink">{label}</label>
      <input id={id} type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder="Por ejemplo: triángulo, MCD, paridad" className="tp-input mt-2 bg-tp-paper" autoComplete="off" />
      {shortcuts.length > 0 && (
        <div className="mt-2 flex flex-wrap items-center gap-2" aria-label={matches.length ? 'Temas que coinciden' : 'Temas parecidos'}>
          <span className="text-xs font-bold text-tp-ink">{matches.length ? 'Ir al tema:' : '¿Quisiste decir…?'}</span>
          {shortcuts.map((topic) => (
            <button key={topic.key} type="button" onClick={() => onPick(topic)} className="tp-pill min-h-9 bg-tp-surface px-3 py-1 text-xs transition-colors hover:bg-tp-yellow">
              {topic.label}{countLabel(topic.count)}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

// The filters in use, each removable, plus «Limpiar todo».
export function ActiveFilters({ tree, filters, categories, change, choose, onClear }) {
  const path = pathOf(tree, filters.area, filters.topics)
  const chips = [
    path.length > 0 && { key: 'area', label: path.map((node) => node.name).join(' › '), remove: () => choose('', '') },
    filters.q.trim() && { key: 'q', label: `«${filters.q.trim()}»`, remove: () => change('q', '') },
    ...filters.categories.map((id) => ({ key: id, label: folderPathNames(id, categories).join(' › ') || 'Carpeta', remove: () => change('categories', filters.categories.filter((c) => c !== id)) })),
  ].filter(Boolean)
  if (!chips.length) return null
  return (
    <div className="flex flex-wrap items-center gap-2" aria-label="Filtros activos">
      {chips.map((chip) => (
        <span key={chip.key} className="tp-pill bg-tp-yellow-soft py-1 text-sm">
          {chip.label}
          <button type="button" onClick={chip.remove} aria-label={`Quitar ${chip.label}`} className="grid h-6 w-6 place-items-center rounded-full hover:bg-tp-surface">×</button>
        </span>
      ))}
      <button type="button" onClick={onClear} className="text-sm font-bold text-tp-violet underline underline-offset-2">Limpiar todo</button>
    </div>
  )
}
