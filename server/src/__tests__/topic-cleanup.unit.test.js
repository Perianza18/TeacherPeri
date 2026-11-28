import { describe, expect, it } from 'vitest'
import { AREA_CLEANUP, PROOF_TECHNIQUE_SLUGS, fullSlug } from '../data/topicCleanup.js'
import { PROBLEM_TOPIC_FIXES } from '../data/problemTopicFixes.js'
import { CleanupError, planTopicCleanup, problemsMissingSubtema } from '../lib/topicCleanup.js'

const AREA_NAMES = { 'omm-combinatorics': 'Combinatoria', 'omm-geometry': 'Geometría', 'omm-number-theory': 'Teoría de Números', 'omm-algebra': 'Álgebra' }

// A database that still has every old subtema, plus a técnica.
function oldDatabase() {
  const topics = []
  for (const [areaSlug, spec] of Object.entries(AREA_CLEANUP)) {
    topics.push({ _id: areaSlug, slug: areaSlug, name: AREA_NAMES[areaSlug], parent: null })
    const shorts = new Set([...Object.keys(spec.rename), ...Object.keys(spec.merge), ...Object.values(spec.merge), ...spec.remove])
    for (const name of spec.final) if (!spec.add.some((a) => a.name === name) && !Object.values(spec.rename).includes(name)) shorts.add(name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-'))
    for (const short of shorts) topics.push({ _id: fullSlug(areaSlug, short), slug: fullSlug(areaSlug, short), name: `old ${short}`, parent: areaSlug })
  }
  // Names of kept subtemas must be their final names.
  for (const topic of topics) {
    const spec = AREA_CLEANUP[topic.parent]
    if (!spec) continue
    const short = topic.slug.slice(spec.prefix.length)
    const finalName = spec.final.find((name) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-') === short)
    if (finalName && !spec.rename[short]) topic.name = finalName
  }
  topics.push({ _id: 'omm-proof', slug: 'omm-proof', name: 'Demostraciones', parent: null })
  topics.push({ _id: PROOF_TECHNIQUE_SLUGS[1], slug: PROOF_TECHNIQUE_SLUGS[1], name: 'Contradicción', parent: 'omm-proof' })
  return topics
}

const newId = (slug) => `new:${slug}`
const plan = (topics, docs, fixes = {}) => planTopicCleanup({ topics, docs, fixes, newId })

// Applies a plan to plain objects, like the script does in the database.
function apply(topics, docs, result) {
  const deleted = new Set(result.deletes.map((t) => t._id))
  const next = topics.filter((t) => !deleted.has(t._id)).map((t) => ({ ...t, name: result.renames.find((r) => r._id === t._id)?.to ?? t.name }))
  next.push(...result.creates)
  const after = (name, field = 'topics') => docs[name].map((doc) => {
    const update = result.updates[name].find((u) => u._id === doc._id)
    if (!update) return doc
    return field === 'topics' ? { ...doc, topics: update.after, tema: update.tema ?? doc.tema } : { ...doc, proposed: { topics: update.after } }
  })
  return { topics: next, docs: { problems: after('problems'), theories: after('theories'), lists: after('lists'), problemsubmissions: after('problemsubmissions', 'proposed') } }
}

describe('limpieza de subtemas', () => {
  const C = 'omm-combinatorics'
  const G = 'omm-geometry'
  const docs = () => ({
    problems: [
      { _id: 'p1', codigo: 'P1', tema: 'Combinatoria', publicationStatus: 'published', topics: [C, fullSlug(C, 'paridad'), fullSlug(C, 'combinaciones'), fullSlug(C, 'conteo')] },
      { _id: 'p2', codigo: 'P2', tema: 'Geometría', publicationStatus: 'published', topics: [G, fullSlug(G, 'alturas'), fullSlug(G, 'perpendicularidad')] },
      { _id: 'p3', codigo: 'P3', tema: 'Demostraciones', publicationStatus: 'published', topics: ['omm-proof', PROOF_TECHNIQUE_SLUGS[1]] },
      { _id: 'p4', codigo: 'P4', tema: 'Combinatoria', publicationStatus: 'published', topics: [C, fullSlug(C, 'congruencias')] },
    ],
    theories: [{ _id: 't1', topics: [G, fullSlug(G, 'tangencias')] }],
    lists: [{ _id: 'l1', topics: [C] }],
    problemsubmissions: [{ _id: 's1', proposed: { topics: [C, fullSlug(C, 'caminos')] } }],
  })

  it('renombra sin cambiar el _id, une moviendo referencias y quita lo borrado', () => {
    const topics = oldDatabase()
    const result = plan(topics, docs())
    const alturas = result.renames.find((r) => r._id === fullSlug(G, 'alturas'))
    expect(alturas.to).toBe('Puntos y rectas notables')
    expect(result.deletes.map((t) => t.slug)).toEqual(expect.arrayContaining([fullSlug(C, 'paridad'), fullSlug(G, 'tangencias'), fullSlug(G, 'perpendicularidad')]))
    expect(result.creates.map((t) => t.name)).toEqual(expect.arrayContaining(['Combinatoria geométrica', 'Polinomios']))
    const p1 = result.updates.problems.find((u) => u.codigo === 'P1')
    // Paridad → Invariantes, Combinaciones → Conteo (already there, no repeat).
    expect(p1.after).toEqual([C, fullSlug(C, 'invariantes'), fullSlug(C, 'conteo')])
    expect(result.updates.problems.find((u) => u.codigo === 'P2').after).toEqual([G, fullSlug(G, 'alturas')])
    expect(result.updates.problems.find((u) => u.codigo === 'P3').after).toEqual(['omm-proof'])
    expect(result.updates.theories[0].after).toEqual([G, fullSlug(G, 'circunferencias')])
    expect(result.updates.lists).toEqual([])
    expect(result.updates.problemsubmissions[0].after).toEqual([C, fullSlug(C, 'conteo')])
    // Old names stay as other names of the survivor.
    expect(result.aliasAdds.get(fullSlug(C, 'invariantes'))).toContain('old paridad')
  })

  it('cada área termina exactamente con su lista final', () => {
    const topics = oldDatabase()
    const after = apply(topics, docs(), plan(topics, docs()))
    for (const [areaSlug, spec] of Object.entries(AREA_CLEANUP)) {
      expect(after.topics.filter((t) => t.parent === areaSlug).map((t) => t.name).sort()).toEqual([...spec.final].sort())
    }
  })

  it('aplica las reclasificaciones y cambia el tema principal', () => {
    const topics = oldDatabase()
    const fixes = { P3: ['Teoría de Números › Primos y factorización'], P4: ['Combinatoria › Conteo', 'Teoría de Números › Congruencias'] }
    const result = plan(topics, docs(), fixes)
    const p3 = result.updates.problems.find((u) => u.codigo === 'P3')
    expect(p3.after).toEqual(['omm-number-theory', fullSlug('omm-number-theory', 'numeros-primos')])
    expect(p3.tema).toBe('Teoría de Números')
    const p4 = result.updates.problems.find((u) => u.codigo === 'P4')
    expect(p4.after).toEqual([C, 'omm-number-theory', fullSlug(C, 'conteo'), fullSlug('omm-number-theory', 'congruencias')])
  })

  it('aplicarla otra vez no cambia nada', () => {
    const topics = oldDatabase()
    const fixes = { P3: ['Teoría de Números › Primos y factorización'] }
    const once = apply(topics, docs(), plan(topics, docs(), fixes))
    const again = plan(once.topics, once.docs, fixes)
    expect(again.renames).toEqual([])
    expect(again.creates).toEqual([])
    expect(again.deletes).toEqual([])
    for (const list of Object.values(again.updates)) expect(list).toEqual([])
  })

  it('se detiene ante un subtema que no menciona, uno que no existe o Polinomios', () => {
    const topics = [...oldDatabase(), { _id: 'x', slug: 'omm-combinatoria-extra', name: 'Extra', parent: C }]
    expect(() => plan(topics, docs())).toThrow(CleanupError)
    expect(() => plan(oldDatabase(), docs(), { P1: ['Combinatoria › Áreas'] })).toThrow(/not a subtema/)
    expect(() => plan(oldDatabase(), docs(), { P1: ['Álgebra › Polinomios'] })).toThrow(/Polinomios/)
  })

  it('avisa de problemas con un área sin subtema', () => {
    const topics = [{ _id: C, slug: C, name: 'Combinatoria' }, { _id: 'k', name: 'Conteo', parent: C }]
    expect(problemsMissingSubtema([{ codigo: 'A', topics: [C] }, { codigo: 'B', topics: [C, 'k'] }], topics)).toEqual([{ codigo: 'A', areas: ['Combinatoria'] }])
  })
})

describe('reclasificaciones guardadas', () => {
  it('usan solo subtemas finales, nunca Polinomios, y cada área tiene un subtema', () => {
    const finals = new Map(Object.entries(AREA_CLEANUP).map(([slug, spec]) => [AREA_NAMES[slug], spec.final]))
    expect(Object.keys(PROBLEM_TOPIC_FIXES).length).toBeGreaterThan(700)
    for (const [code, labels] of Object.entries(PROBLEM_TOPIC_FIXES)) {
      expect(labels.length, code).toBeGreaterThan(0)
      for (const label of labels) {
        const [area, sub] = label.split(' › ')
        expect(finals.get(area), `${code}: ${label}`).toContain(sub)
        expect(sub).not.toBe('Polinomios')
      }
    }
  })
})
