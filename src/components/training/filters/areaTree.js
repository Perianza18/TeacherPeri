import { useEffect, useState } from 'react'
import { apiFetch } from '../../../lib/api'
import { normalize } from '../../../lib/submissions'
import { bestMatch, closest } from '../../../lib/topicMatch'

export const countLabel = (count) => count === null || count === undefined ? '' : ` (${count})`

// The four olympiad áreas, always shown as tiles, with the same colors as the
// library card strips. The API filters an área by name (?area=), matching the
// Topic tree or the older `tema` field.
export const MAIN_AREAS = [
  { name: 'Geometría', color: 'bg-tp-sky', glyph: '△' },
  { name: 'Álgebra', color: 'bg-tp-tint-violet', glyph: 'x²' },
  { name: 'Teoría de Números', color: 'bg-tp-mint', glyph: '≡' },
  { name: 'Combinatoria', color: 'bg-tp-orange', glyph: 'n!' },
]

// Builds the área tree: the four áreas, each with its subtemas (Topics whose
// `parent` is the área), and how many items of this library each one has.
// Subtemas with no items are hidden. Other top topics («Cómo entrenar»…) go
// to «Otros temas» only when they have items; Problemas leaves out
// «Demostraciones» (técnicas de demostración are not a problem filter).
// `library` null: the library has no área filter, so nothing is fetched.
const HIDDEN_ROOTS = { problems: ['Demostraciones'] }

export function useAreaTree(library, source = null) {
  const [data, setData] = useState({ topics: [], counts: null, loaded: false, error: false })
  useEffect(() => {
    if (!library) return undefined
    let cancelled = false
    const query = `library=${library}${source ? `&source=${source}` : ''}`
    Promise.all([apiFetch('/api/topics'), apiFetch(`/api/topics/counts?${query}`).catch(() => null)])
      .then(([topics, counts]) => { if (!cancelled) setData({ topics, counts, loaded: true, error: false }) })
      .catch(() => { if (!cancelled) setData({ topics: [], counts: null, loaded: true, error: true }) })
    return () => { cancelled = true }
  }, [library, source])

  const { topics, counts, loaded, error } = data
  const topicCount = (topic) => counts?.topics ? counts.topics[topic._id] || 0 : null
  const areaCount = (name) => counts?.areas ? counts.areas[name] || 0 : null
  const childrenOf = (topic) => !topic ? [] : topics
    .filter((t) => String(t.parent) === String(topic._id) && (counts?.topics ? topicCount(t) > 0 : true))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
    .map((t) => ({ id: t._id, name: t.name, aliases: t.aliases || [], count: topicCount(t) }))
  const roots = topics.filter((t) => !t.parent)
  const rootNamed = (name) => roots.find((t) => normalize(t.name) === normalize(name))
  const main = MAIN_AREAS.map((area) => ({ ...area, count: areaCount(area.name), children: childrenOf(rootNamed(area.name)) }))
  const mainNames = new Set([...MAIN_AREAS.map((area) => area.name), ...(HIDDEN_ROOTS[library] || [])].map(normalize))
  const others = roots
    .filter((t) => !mainNames.has(normalize(t.name)) && (counts?.areas ? areaCount(t.name) > 0 : true))
    .sort((a, b) => a.name.localeCompare(b.name, 'es'))
    .map((t) => ({ name: t.name, count: areaCount(t.name), children: childrenOf(t) }))
  return { main, others, ready: loaded, error }
}

// The chosen área and subtema: [área] or [área, subtema].
export function pathOf(tree, area, topicId) {
  const node = [...tree.main, ...tree.others].find((entry) => entry.name === area)
  if (!node) return area ? [{ name: area, children: [] }] : []
  const child = topicId && node.children.find((c) => String(c.id) === String(topicId))
  return child ? [node, child] : [node]
}

// Áreas and subtemas matching what the student typed, with the same rules as
// the Subtema picker (lib/topicMatch.js): accents, capitals, signs and spaces
// don't matter, other names count («palomar» → «Combinatoria › Principio de
// casillas») and small typos are forgiven («casilas»).
// Returns { matches, didYouMean }: `matches` when the text appears in a name;
// otherwise `didYouMean`, the closest ones, for «¿Quisiste decir…?».
export function matchingTopics(tree, query) {
  const exact = []
  const approximate = []
  const entries = []
  for (const area of [...tree.main, ...tree.others]) {
    const areaEntry = { key: area.name, area: area.name, topic: '', label: area.name, count: area.count, name: area.name, aliases: [] }
    entries.push(areaEntry)
    const areaMatch = bestMatch(query, area.name)
    if (areaMatch) (areaMatch.rank <= 3 ? exact : approximate).push({ ...areaEntry, rank: areaMatch.rank })
    for (const child of area.children) {
      const entry = { key: String(child.id), area: area.name, topic: child.id, label: `${area.name} › ${child.name}`, count: child.count, name: child.name, aliases: child.aliases || [] }
      entries.push(entry)
      const match = bestMatch(query, child.name, child.aliases || [])
      if (match) (match.rank <= 3 ? exact : approximate).push({ ...entry, rank: match.rank + (match.alias ? 0.5 : 0) })
    }
  }
  const byRank = (a, b) => a.rank - b.rank || a.label.localeCompare(b.label, 'es')
  if (exact.length) return { matches: exact.sort(byRank).slice(0, 6), didYouMean: [] }
  const didYouMean = approximate.length ? approximate.sort(byRank).slice(0, 3) : closest(query, entries.filter((entry) => entry.topic), 3)
  return { matches: [], didYouMean }
}
