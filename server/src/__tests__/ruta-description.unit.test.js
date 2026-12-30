import { describe, expect, it } from 'vitest'
import { buildMvpManifest } from '../data/mvpManifest.js'
import { rutaDescription } from '../../../src/lib/rutaDescription.js'

describe('rutaDescription', () => {
  it('hides the importer template and keeps what a person wrote', () => {
    const stored = buildMvpManifest().filter((entry) => entry.model === 'Path').map((entry) => entry.data)
    const templated = stored.filter((path) => path.description.startsWith('Recorre las lecciones disponibles de'))
    expect(templated.length).toBeGreaterThan(0)
    for (const path of templated) expect(rutaDescription(path)).toBe('')
    expect(rutaDescription({ description: 'Ángulos y paralelas.' })).toBe('Ángulos y paralelas.')
    expect(rutaDescription(null)).toBe('')
  })
})
