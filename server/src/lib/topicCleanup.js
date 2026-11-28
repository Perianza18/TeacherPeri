// Plans the subtema cleanup (data/topicCleanup.js) and the per-problem fixes
// (data/problemTopicFixes.js) against one database's documents, without
// writing anything. server/src/scripts/clean-up-topics.js applies the plan.
// Running it again on a cleaned database plans no changes.
import { normalizeSlug } from '../models/content.js'
import { AREA_CLEANUP, PROOF_TECHNIQUE_SLUGS, fullSlug } from '../data/topicCleanup.js'

const str = (value) => String(value)
const sameList = (a, b) => a.length === b.length && a.every((value, index) => str(value) === str(b[index]))
const unique = (ids) => ids.filter((id, index) => ids.findIndex((other) => str(other) === str(id)) === index)

export class CleanupError extends Error {}

// topics: every Topic. docs: { problems, theories, lists, problemsubmissions }
// (submissions keep their topics in `proposed.topics`). fixes: { código:
// ['Área › Subtema', …] }, the exact áreas and subtemas a problem ends with.
// newId(slug): the _id for a topic the plan creates.
export function planTopicCleanup({ topics, docs, fixes = {}, newId, requireAllFixCodes = false }) {
  const bySlug = new Map(topics.map((topic) => [topic.slug, topic]))
  const remap = new Map() // old id → new id, or null to drop
  const renames = []
  const creates = []
  const deletes = []
  const aliasAdds = new Map() // survivor id → names to keep as other names
  const finalByArea = new Map()

  const create = (areaRoot, slug, name) => {
    const topic = { _id: newId(slug), name, slug, parent: areaRoot._id }
    creates.push(topic)
    bySlug.set(slug, topic)
    return topic
  }
  const keepAlias = (survivor, names) => aliasAdds.set(str(survivor._id), [...(aliasAdds.get(str(survivor._id)) || []), ...names])

  for (const [areaSlug, spec] of Object.entries(AREA_CLEANUP)) {
    const root = bySlug.get(areaSlug)
    if (!root) throw new CleanupError(`Missing área ${areaSlug}`)
    const slugOf = (short) => fullSlug(areaSlug, short)
    const nameFor = (short) => spec.rename[short] || spec.final.find((name) => normalizeSlug(name) === short)
    const ensure = (short) => bySlug.get(slugOf(short)) || create(root, slugOf(short), nameFor(short))

    for (const [short, name] of Object.entries(spec.rename)) {
      const topic = bySlug.get(slugOf(short))
      if (topic && topic.name !== name) { renames.push({ _id: topic._id, from: topic.name, to: name }); keepAlias(topic, [topic.name]) }
    }
    for (const [short, into] of Object.entries(spec.merge)) {
      const topic = bySlug.get(slugOf(short))
      if (!topic) continue
      const survivor = ensure(into)
      remap.set(str(topic._id), survivor._id)
      deletes.push(topic)
      keepAlias(survivor, [topic.name, ...(topic.aliases || [])])
    }
    for (const short of spec.remove) {
      const topic = bySlug.get(slugOf(short))
      if (!topic) continue
      remap.set(str(topic._id), null)
      deletes.push(topic)
    }
    for (const { name, slug } of spec.add) if (!bySlug.has(slugOf(slug))) create(root, slugOf(slug), name)

    // What the área holds afterwards must be exactly the final list.
    const after = new Map()
    for (const topic of [...topics, ...creates]) {
      if (str(topic.parent) !== str(root._id) || remap.has(str(topic._id)) || topic.reviewStatus === 'rejected') continue
      const renamed = renames.find((r) => str(r._id) === str(topic._id))
      after.set(renamed ? renamed.to : topic.name, topic)
    }
    for (const name of spec.final) if (!after.has(name)) after.set(name, create(root, slugOf(normalizeSlug(name)), name))
    const extra = [...after.keys()].filter((name) => !spec.final.includes(name))
    if (extra.length) throw new CleanupError(`${root.name} has subtemas the cleanup does not mention: ${extra.join(', ')}`)
    finalByArea.set(root.name, { root, subtemas: after })
  }
  for (const slug of PROOF_TECHNIQUE_SLUGS) {
    const topic = bySlug.get(slug)
    if (topic) remap.set(str(topic._id), null)
  }

  const mapIds = (ids = []) => unique(ids.flatMap((id) => {
    if (!remap.has(str(id))) return [id]
    const next = remap.get(str(id))
    return next ? [next] : []
  }))

  // «Área › Subtema» → [root, subtema]
  const resolveFix = (code, label) => {
    const [areaName, subName] = label.split('›').map((part) => part.trim())
    const area = finalByArea.get(areaName)
    const sub = area?.subtemas.get(subName)
    if (!sub) throw new CleanupError(`${code}: «${label}» is not a subtema of the final list`)
    if (subName === 'Polinomios') throw new CleanupError(`${code}: Polinomios is not used yet`)
    return [area.root, sub]
  }

  const updates = { problems: [], theories: [], lists: [], problemsubmissions: [] }
  const seenCodes = new Set()
  for (const problem of docs.problems || []) {
    const before = problem.topics || []
    let after = mapIds(before)
    let tema = problem.tema
    const fix = fixes[problem.codigo]
    if (fix) {
      seenCodes.add(problem.codigo)
      const pairs = fix.map((label) => resolveFix(problem.codigo, label))
      const roots = unique(pairs.map(([root]) => root._id))
      after = [...roots, ...unique(pairs.map(([, sub]) => sub._id))]
      tema = pairs[0][0].name
    }
    if (!sameList(before, after) || tema !== problem.tema) updates.problems.push({ _id: problem._id, codigo: problem.codigo, before, after, temaBefore: problem.tema, tema })
  }
  const missingFixCodes = Object.keys(fixes).filter((code) => !seenCodes.has(code))
  if (requireAllFixCodes && missingFixCodes.length) throw new CleanupError(`Fixes for problems that do not exist: ${missingFixCodes.join(', ')}`)
  for (const name of ['theories', 'lists']) for (const doc of docs[name] || []) {
    const before = doc.topics || []
    const after = mapIds(before)
    if (!sameList(before, after)) updates[name].push({ _id: doc._id, before, after })
  }
  for (const doc of docs.problemsubmissions || []) {
    const before = doc.proposed?.topics || []
    const after = mapIds(before)
    if (!sameList(before, after)) updates.problemsubmissions.push({ _id: doc._id, before, after })
  }

  return { renames, creates, deletes, aliasAdds, updates, missingFixCodes, finalByArea }
}

// Published problems that, after the plan, have an área without a subtema
// from that área. Each entry: { codigo, areas: [names] }.
export function problemsMissingSubtema(problems, topicsAfter) {
  const byId = new Map(topicsAfter.map((topic) => [str(topic._id), topic]))
  const areaIds = new Set(Object.keys(AREA_CLEANUP).map((slug) => topicsAfter.find((t) => t.slug === slug)).filter(Boolean).map((t) => str(t._id)))
  const result = []
  for (const problem of problems) {
    const ids = (problem.topics || []).map(str)
    const missing = ids.filter((id) => areaIds.has(id) && !ids.some((other) => str(byId.get(other)?.parent) === id))
    if (missing.length) result.push({ codigo: problem.codigo, areas: missing.map((id) => byId.get(id).name) })
  }
  return result
}
