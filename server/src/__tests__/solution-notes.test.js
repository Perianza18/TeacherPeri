import mongoose from 'mongoose'
import request from 'supertest'
import { describe, expect, it } from 'vitest'
import app from '../app.js'
import Problem from '../models/Problem.js'
import { migrateSolutionNotes } from '../scripts/migrate-solution-notes.js'

const NOTE = 'La hoja oficial de respuestas no marca ninguna opción para este problema.'
const problem = (codigo, extra) => Problem.create({
  codigo, titulo: 'Problema', enunciado: 'Sea $N = 8^{2024}$. ¿Cuánto vale $N/4^{2020}$?', año: '2024', tema: 'Álgebra',
  tipo: 'Examen', dificultad: 'Fácil', publicationStatus: 'published', ...extra,
})

describe('solution notes migration', () => {
  it('moves a note-only solution to sourceNote and the API stops offering a solution', async () => {
    const noted = await problem('TP-NOTE-1', { solution: `Nota: ${NOTE}` })
    const solved = await problem('TP-NOTE-2', { solution: 'Respuesta: (b) $4^{1008}$' })

    const dry = await migrateSolutionNotes(mongoose.connection.db, false)
    expect(dry).toMatchObject({ candidates: 1, problemsChanged: 1, codes: ['TP-NOTE-1'] })
    expect((await Problem.findById(noted._id).lean()).solution).toBe(`Nota: ${NOTE}`)

    await migrateSolutionNotes(mongoose.connection.db, true)
    const res = await request(app).get(`/api/problems/${noted._id}`)
    expect(res.status).toBe(200)
    expect(res.body.solution).toBeUndefined()
    expect(res.body.sourceNote).toBe(NOTE)
    expect((await Problem.findById(solved._id).lean()).solution).toBe('Respuesta: (b) $4^{1008}$')

    expect(await migrateSolutionNotes(mongoose.connection.db, true)).toMatchObject({ problemsChanged: 0 })
  })
})
