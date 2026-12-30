import { describe, expect, it } from 'vitest'
import { IMAGE_MAX_BYTES, ImageError, parseImageList, processImage } from '../lib/images.js'
import { rankingExclusion } from '../lib/rankings.js'

const urls = Array.from({ length: 5 }, (_, index) => ({
  image: String(index).padStart(24, '0'),
  alt: 'Figura con los puntos $A$ y $B$',
}))

describe('Adjuntos de soluciones y elegibilidad para rankings', () => {
  it('comparte las validaciones de imágenes y las coloca dentro de la solución', async () => {
    const parse = (value) => parseImageList(value, { communitySolution: true })
    expect(parse(urls)).toEqual({ error: 'Una solución puede tener como máximo 4 imágenes.' })
    expect(parse(urls.slice(0, 4)).images.every((entry) => entry.placement === 'solution')).toBe(true)
    expect(parse([{ ...urls[0], alt: '' }]).error).toMatch(/Describe la imagen/)
    await expect(processImage(Buffer.alloc(IMAGE_MAX_BYTES + 1))).rejects.toMatchObject({ status: 413 })
    await expect(processImage(Buffer.from('<svg></svg>'))).rejects.toBeInstanceOf(ImageError)
  })

  it('incluye por omisión al equipo y aplica la configuración según el rol', () => {
    expect(rankingExclusion({ role: 'editor' })).toBeNull()
    expect(rankingExclusion({ role: 'teacherperi', teamRankingIncluded: false })).toBe('team')
    expect(rankingExclusion({ role: 'user', teamRankingIncluded: false })).toBeNull()
    expect(rankingExclusion({ role: 'user', hideFromRankings: true })).toBe('hidden')
  })
})
