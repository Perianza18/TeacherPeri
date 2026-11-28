// Forgiving match between what someone typed and a subtema's name or one of
// its other names (`aliases`). Used by the Problemas search box
// (components/training/filters/areaTree.js) and the Subtema picker of
// «Proponer un problema» (lib/topics.js), so both behave the same:
//   - accents, capitals, punctuation, hyphens and spaces don't matter:
//     «ma-mg» = «mamg» = «MA MG» = «MA-MG»;
//   - small typos are forgiven: one wrong, missing, extra or swapped letter in
//     words of 4 to 7 letters, two in longer ones («casilas», «pitagoras»,
//     «congruensias»);
//   - with no match at all, `closest` gives the nearest names for
//     «¿Quisiste decir…?».

// Lowercase, without accents.
export const fold = (text) => String(text ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
// Only letters and digits: «MA-MG» → «mamg».
export const compact = (text) => fold(text).replace(/[^a-z0-9]+/g, '')
const words = (text) => fold(text).split(/[^a-z0-9]+/).filter(Boolean)

// How many typos a typed text of this length may have.
export function typoAllowance(length) {
  if (length >= 8) return 2
  if (length >= 4) return 1
  return 0
}

// Edit distance with swapped neighbours counting as one change («pitagoars»).
// Stops early (returns max + 1) once the distance must exceed `max`.
export function editDistance(a, b, max = Infinity) {
  if (Math.abs(a.length - b.length) > max) return max + 1
  let before = null
  let previous = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i += 1) {
    const current = [i]
    let rowMin = i
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let value = Math.min(previous[j] + 1, current[j - 1] + 1, previous[j - 1] + cost)
      if (before && i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) value = Math.min(value, before[j - 2] + 1)
      current.push(value)
      rowMin = Math.min(rowMin, value)
    }
    if (rowMin > max) return max + 1
    before = previous
    previous = current
  }
  return previous[b.length]
}

// Rank of `text` for the typed `query` (lower is better), or null:
//   0 same, 1 starts with it, 2 a word starts with it, 3 contains it,
//   5 same up to small typos, 6 a word starts with it up to small typos.
export function matchRank(query, text) {
  const q = compact(query)
  if (q.length < 2) return null
  const t = compact(text)
  if (!t) return null
  if (t === q) return 0
  if (t.startsWith(q)) return 1
  const textWords = words(text)
  if (textWords.some((word) => word.startsWith(q))) return 2
  if (t.includes(q)) return 3
  const allowed = typoAllowance(q.length)
  if (!allowed) return null
  const candidates = [t, ...textWords]
  if (candidates.some((candidate) => editDistance(q, candidate, allowed) <= allowed)) return 5
  // Still typing a long word: «congruens» for «congruencias».
  if (q.length >= 5 && candidates.some((candidate) => candidate.length > q.length && editDistance(q, candidate.slice(0, q.length), allowed) <= allowed)) return 6
  return null
}

// The best rank among a subtema's name and other names, saying which other
// name matched: { rank, alias } (alias null when the name itself matched).
export function bestMatch(query, name, aliases = []) {
  const byName = matchRank(query, name)
  let best = byName === null ? null : { rank: byName, alias: null }
  for (const alias of aliases) {
    const rank = matchRank(query, alias)
    // The name wins a tie; another name needs to match clearly better.
    if (rank !== null && (!best || rank < best.rank)) best = { rank, alias }
  }
  return best
}

// For «¿Quisiste decir…?»: how close the typed text is to a name, comparing
// the whole text and each typed word (3+ letters) with whole names and their
// single words. Returns how many changes are left over the loose limit (a
// third of the piece's length, at least 2): 0 or less means «close», and
// lower is closer. «polinomeos» is close to «Polinomios», «trianguloss
// rectos» to «Triángulos».
export function closeness(query, name, aliases = []) {
  const pieces = [...new Set([compact(query), ...words(query).filter((word) => word.length >= 3)])].filter((piece) => piece.length >= 3)
  let best = Infinity
  for (const piece of pieces) {
    const allowed = Math.max(2, Math.ceil(piece.length / 3))
    for (const text of [name, ...aliases]) {
      for (const candidate of [compact(text), ...words(text)]) {
        best = Math.min(best, editDistance(piece, candidate, allowed + 1) - allowed)
      }
    }
  }
  return best
}

// Up to `limit` entries close to the typed text, nearest first. `entries`
// are { name, aliases, ... }; returns the same objects.
export function closest(query, entries, limit = 3) {
  if (compact(query).length < 3) return []
  return entries
    .map((entry) => ({ entry, score: closeness(query, entry.name, entry.aliases || []) }))
    .filter((item) => item.score <= 0)
    .sort((a, b) => a.score - b.score || a.entry.name.localeCompare(b.entry.name, 'es'))
    .slice(0, limit)
    .map((item) => item.entry)
}
