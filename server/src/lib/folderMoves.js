// ---------------------------------------------------------------------------
// What a change to an exam folder (rename, move, merge) does to the problems
// inside it and below it.
//
// An approved community problem carries an automatic credit that starts with
// its folder path: «USAMO › USAMO 2021. Propuesto por @ana.» When that path
// changes, the credit follows it. A credit written by hand, or an official
// credit («Olimpiada Mexicana de Matemáticas, Regional Sureste»), does not
// start with the path and is never touched. Community problems (those with an
// author) also read their competition and year from the path, like
// server/src/lib/submissions.js derivedProblemFields.
//
// Everything is computed against two folder maps, `before` and `after`, so
// a dry run can say what would change without writing anything.
// ---------------------------------------------------------------------------

import Problem from '../models/Problem.js'
import { normalizeSlug } from '../models/content.js'
import { folderPath, pathYear } from './examFolders.js'

const MAX_LINES = 10

// The path below «Exámenes»: ['USAMO', 'USAMO 2021'].
export const pathBelowRoot = (id, folders) => folderPath(id, folders).slice(1)
export const folderLabel = (id, folders) => `«${folderPath(id, folders).join(' › ')}»`

// A copy of the folder map with some folders changed: { [id]: { parent } }.
export function withFolders(map, edits) {
  const next = new Map(map)
  for (const [id, fields] of Object.entries(edits)) next.set(String(id), { ...map.get(String(id)), ...fields })
  return next
}

// A live (not hidden) exam folder under `parentId` already called `name`
// (case and accents ignored), the same rule as Category.js.
export function siblingNamed(name, parentId, map, except = []) {
  const wanted = normalizeSlug(name)
  const skip = new Set(except.map(String))
  return [...map.values()].find((folder) => folder.kind === 'exam' && folder.reviewStatus !== 'rejected' && !skip.has(String(folder._id))
    && String(folder.parent ?? '') === String(parentId ?? '') && normalizeSlug(folder.name) === wanted) || null
}

// The new credit when the path at its start changed, else the same text.
export function movedCredit(credit, oldPath, newPath) {
  const oldText = oldPath.join(' › ')
  const newText = newPath.join(' › ')
  if (!credit || !oldText || !newText || oldText === newText || !credit.startsWith(`${oldText}. `)) return credit
  return `${newText}. ${credit.slice(oldText.length + 2)}`
}

// The fields of one problem that change when it goes from folder `from`
// (read in `before`) to folder `to` (read in `after`).
export function problemPathUpdate(problem, { from, to, before, after }) {
  const set = {}
  if (String(from) !== String(to)) {
    const categories = []
    for (const id of problem.categories || []) {
      const next = String(id) === String(from) ? String(to) : String(id)
      if (!categories.includes(next)) categories.push(next)
    }
    set.categories = categories
  }
  const oldPath = pathBelowRoot(from, before)
  const newPath = pathBelowRoot(to, after)
  if (oldPath.join(' › ') !== newPath.join(' › ')) {
    const credit = movedCredit(problem.sourceAttribution, oldPath, newPath)
    if (credit !== problem.sourceAttribution) set.sourceAttribution = credit
    if (problem.author) {
      const competition = newPath[0] ?? null
      if ((problem.competition ?? null) !== competition) set.competition = competition
      const year = pathYear(newPath)
      if (year && year !== problem.año) set.año = year
    }
  }
  return set
}

// Every problem filed in one of `folderIds` (deleted ones too, so a restore
// never lands in a hidden folder), with what changes for it. `moveTo` maps a
// folder id to the folder its problems go to (a merge).
export async function problemUpdatesFor(folderIds, before, after, moveTo = new Map()) {
  const ids = new Set(folderIds.map(String))
  const problems = await Problem.find({ categories: { $in: [...ids] } })
    .select('codigo categories sourceAttribution competition año author deletedAt').sort({ codigo: 1 }).lean()
  const updates = []
  for (const problem of problems) {
    const from = (problem.categories || []).map(String).find((id) => ids.has(id))
    const to = moveTo.get(from) ?? from
    const set = problemPathUpdate(problem, { from, to, before, after })
    updates.push({ problem, from, to, set })
  }
  return updates
}

export async function applyProblemUpdates(updates) {
  const writes = updates.filter((u) => Object.keys(u.set).length).map((u) => ({ updateOne: { filter: { _id: u.problem._id }, update: { $set: u.set } } }))
  if (writes.length) await Problem.bulkWrite(writes)
  return writes.length
}

// «U-00001, U-00002, … y 4 más»
export function codeList(codes, max = MAX_LINES) {
  if (codes.length <= max) return codes.join(', ')
  return `${codes.slice(0, max).join(', ')} y ${codes.length - max} más`
}

// Readable lines for the credits and fields that change.
export function updateLines(updates) {
  const lines = []
  const credits = updates.filter((u) => u.set.sourceAttribution !== undefined)
  for (const u of credits.slice(0, MAX_LINES)) lines.push(`Crédito de ${u.problem.codigo}: «${u.problem.sourceAttribution}» → «${u.set.sourceAttribution}»`)
  if (credits.length > MAX_LINES) lines.push(`… y el crédito de ${credits.length - MAX_LINES} problemas más.`)
  const years = updates.filter((u) => u.set.año !== undefined)
  if (years.length) lines.push(`Año tomado de la carpeta en ${codeList(years.map((u) => `${u.problem.codigo} (${u.set.año})`))}.`)
  const competitions = updates.filter((u) => u.set.competition !== undefined)
  if (competitions.length) lines.push(`Competencia tomada de la carpeta en ${codeList(competitions.map((u) => u.problem.codigo))}.`)
  return lines
}
