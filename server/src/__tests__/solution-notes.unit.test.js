import { describe, expect, it } from 'vitest'
import { noteOnlySolution } from '../lib/sourceNotes.js'
import { planSolutionNotes, solutionNotesTarget } from '../scripts/migrate-solution-notes.js'
import { recordProblems } from '../scripts/import-exam-problems.js'

const NOTE = 'La hoja oficial de respuestas no marca ninguna opción para este problema.'

describe('source notes', () => {
  it('recognises a solution that is only a «Nota:» line', () => {
    expect(noteOnlySolution(`Nota: ${NOTE}`)).toBe(NOTE)
    expect(noteOnlySolution(`  Nota:   ${NOTE}\n`)).toBe(NOTE)
    expect(noteOnlySolution('Respuesta: (c) $16$')).toBeNull()
    expect(noteOnlySolution(`Nota: ${NOTE}\n\nSin embargo, $N = 2^{6072}$…`)).toBeNull()
    expect(noteOnlySolution('Basta notar que… Nota: así sale.')).toBeNull()
    expect(noteOnlySolution('')).toBeNull()
    expect(noteOnlySolution(undefined)).toBeNull()
  })

  it('moves only note-only solutions and is idempotent', () => {
    const rows = [
      { _id: 1, codigo: 'A', solution: `Nota: ${NOTE}` },
      { _id: 2, codigo: 'B', solution: 'Respuesta: 5' },
      { _id: 3, codigo: 'C', solution: `Nota: ${NOTE}`, images: [{ placement: 'solution' }] },
      { _id: 4, codigo: 'D', solution: `Nota: ${NOTE}`, sourceNote: 'Otra nota.' },
      { _id: 5, codigo: 'E', solution: `Nota: ${NOTE}`, sourceNote: NOTE, images: [{ placement: 'statement' }] },
    ]
    expect(planSolutionNotes(rows)).toEqual([
      { _id: 1, codigo: 'A', sourceNote: NOTE },
      { _id: 5, codigo: 'E', sourceNote: NOTE },
    ])
    expect(planSolutionNotes([{ _id: 1, codigo: 'A', sourceNote: NOTE }])).toEqual([])
  })

  it('needs an explicit database to write', () => {
    expect(() => solutionNotesTarget({}, false)).toThrow()
    expect(() => solutionNotesTarget({ MONGO_SOLUTION_NOTES_URI: 'mongodb://localhost/teacherperi' }, true)).toThrow()
  })

  it('keeps notes out of imported solutions', () => {
    const record = (extra) => ({
      codigo: 'X-1', titulo: 'Problema 1', enunciado: '¿Cuánto es $1+1$?', sourceAttribution: 'Fuente.', año: '2024', tema: 'Álgebra',
      tipo: 'OMM Regional', competition: 'OMM Regional', difficulty: 'basico', dificultad: 'Fácil', problemNumber: 1, publicationStatus: 'published', ...extra,
    })
    expect(recordProblems([record({ sourceNote: NOTE })], 'a.json')).toEqual([])
    expect(recordProblems([record({ solution: `Nota: ${NOTE}` })], 'a.json').join(' ')).toMatch(/sourceNote/)
    expect(recordProblems([record({ sourceNote: `Nota: ${NOTE}` })], 'a.json').join(' ')).toMatch(/without «Nota:»/)
  })
})
