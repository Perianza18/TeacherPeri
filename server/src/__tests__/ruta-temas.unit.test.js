import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { PATH_TEMAS } from '../../../shared/pathTemas.js'
import { OMM_CURRICULUM } from '../data/ommCurriculum.js'
import { temasForPath } from '../data/pathTemas.js'
import { planRutaTemas, rutaTemasTarget } from '../scripts/migrate-ruta-temas.js'

const AREA_TEMAS = PATH_TEMAS.slice(0, 4)

describe('ruta temas', () => {
  it('gives every curriculum ruta valid temas, in the bar order, with General only alone', () => {
    for (const path of OMM_CURRICULUM.paths) {
      const temas = temasForPath(path)
      expect(temas.length, path.slug).toBeGreaterThan(0)
      expect(temas.every((tema) => PATH_TEMAS.includes(tema)), path.slug).toBe(true)
      expect(temas, path.slug).toEqual([...temas].sort((a, b) => PATH_TEMAS.indexOf(a) - PATH_TEMAS.indexOf(b)))
      if (temas.includes('General')) expect(temas, path.slug).toEqual(['General'])
    }
  })

  it('gives a parent ruta every área tema its child rutas cover', () => {
    const bySlug = new Map(OMM_CURRICULUM.paths.map((path) => [path.slug, path]))
    for (const { parentSlug, childSlug } of OMM_CURRICULUM.references) {
      const parent = temasForPath(bySlug.get(parentSlug))
      for (const tema of temasForPath(bySlug.get(childSlug)).filter((t) => AREA_TEMAS.includes(t))) {
        expect(parent, `${parentSlug} ⊇ ${childSlug}`).toContain(tema)
      }
    }
  })

  it('keeps both RUTAS_TEMAS tables in sync with the data', () => {
    for (const file of ['docs/RUTAS_TEMAS.md', 'docs/es/RUTAS_TEMAS.md']) {
      const rows = new Map(readFileSync(file, 'utf8').split('\n')
        .map((line) => /^\| (.+?) \| `([a-z0-9-]+)` \| (.+?) \|$/.exec(line))
        .filter(Boolean)
        .map(([, , slug, temas]) => [slug, temas.split(', ')]))
      expect(rows.size, file).toBe(OMM_CURRICULUM.paths.length)
      for (const path of OMM_CURRICULUM.paths) expect(rows.get(path.slug), `${file} ${path.slug}`).toEqual(temasForPath(path))
    }
  })
})

describe('ruta temas migration', () => {
  const assigned = new Map([['a', ['Álgebra']], ['g', ['General']]])

  it('updates rutas with etiquetas or other temas, skips finished ones and lists unknown slugs', () => {
    const plan = planRutaTemas([
      { _id: 1, slug: 'a', tags: [] },
      { _id: 2, slug: 'g', temas: ['General'] },
      { _id: 3, slug: 'nueva', tags: [] },
    ], assigned)
    expect(plan.unknown).toEqual(['nueva'])
    expect(plan.updates).toEqual([{ _id: 1, slug: 'a', before: [], temas: ['Álgebra'] }])
    expect(planRutaTemas([{ _id: 2, slug: 'g', temas: ['Álgebra'] }], assigned).updates).toHaveLength(1)
  })

  it('needs its own URI and the exact database name to write', () => {
    const uri = 'mongodb://127.0.0.1:27017/teacherperi_dev'
    expect(() => rutaTemasTarget({})).toThrow('MONGO_RUTA_TEMAS_URI')
    expect(rutaTemasTarget({ MONGO_RUTA_TEMAS_URI: uri }).dbName).toBe('teacherperi_dev')
    expect(() => rutaTemasTarget({ MONGO_RUTA_TEMAS_URI: uri }, true)).toThrow('RUTA_TEMAS_CONFIRM')
    expect(rutaTemasTarget({ MONGO_RUTA_TEMAS_URI: uri, RUTA_TEMAS_CONFIRM: 'teacherperi_dev' }, true).dbName).toBe('teacherperi_dev')
  })
})
