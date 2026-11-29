import { describe, it, expect } from 'vitest'
import { nextTabIndex, plural, profilePath, relativeTime, tabsFor, userListPath, userQuery } from '../../../src/lib/profile.js'
import { AVATARS, AVATAR_COLORS, PREMIUM_AVATARS, avatarById, avatarFill } from '../../../src/lib/avatars.js'
import { AVATAR_COLORS as COLOR_IDS, AVATAR_IDS, AVATAR_PRICES } from '../lib/profile.js'

describe('Mi Espacio en el sitio', () => {
  it('visitantes ven Comentarios, Guardados e Insignias; el dueño ve las cinco pestañas', () => {
    expect(tabsFor(false).map((t) => t.label)).toEqual(['Comentarios', 'Guardados', 'Insignias'])
    expect(tabsFor(true).map((t) => t.label)).toEqual(['Actividad', 'Comentarios', 'Guardados', 'Mis envíos', 'Insignias'])
    expect(tabsFor(true).find((t) => t.id === 'guardados').color).toBe('bg-tp-orange')
    expect(tabsFor(true).every((t) => !/text-white/.test(t.color))).toBe(true)
  })

  it('flechas, Inicio y Fin recorren las pestañas en círculo', () => {
    expect(nextTabIndex('ArrowRight', 4, 5)).toBe(0)
    expect(nextTabIndex('ArrowLeft', 0, 5)).toBe(4)
    expect(nextTabIndex('Home', 3, 5)).toBe(0)
    expect(nextTabIndex('End', 1, 5)).toBe(4)
    expect(nextTabIndex('Enter', 1, 5)).toBeNull()
  })

  it('tiempo relativo en español', () => {
    const now = Date.UTC(2026, 10, 22, 12)
    const ago = (ms) => new Date(now - ms)
    expect(relativeTime(ago(2 * 3600e3), now)).toBe('hace 2 h')
    expect(relativeTime(ago(26 * 3600e3), now)).toBe('ayer')
    expect(relativeTime(ago(3 * 86400e3), now)).toBe('hace 3 días')
    expect(relativeTime(ago(5 * 60e3), now)).toBe('hace 5 min')
  })

  it('enlaces y plurales', () => {
    expect(profilePath('ana maría')).toBe('/perfil/ana%20mar%C3%ADa')
    expect(plural(1, 'elemento', 'elementos')).toBe('1 elemento')
    expect(plural(3, 'elemento', 'elementos')).toBe('3 elementos')
  })

  it('el sitio dibuja exactamente los avatares que el servidor acepta', () => {
    expect(AVATARS.map((a) => a.id)).toEqual([...AVATAR_IDS])
    expect(AVATAR_COLORS.map((c) => c.id)).toEqual([...COLOR_IDS])
  })

  it('cada dibujo tiene su imagen y cada figura sus trazos', () => {
    expect(PREMIUM_AVATARS).toHaveLength(17)
    for (const avatar of AVATARS) expect(avatar.src || avatar.paths?.length, avatar.id).toBeTruthy()
  })

  it('cada dibujo cuesta lo mismo en el sitio y en el servidor; solo «π» es gratis', () => {
    expect(Object.fromEntries(PREMIUM_AVATARS.map((a) => [a.id, a.price]))).toEqual({ ...AVATAR_PRICES })
    expect(AVATARS.filter((a) => a.src && !a.price)).toEqual([])
  })

  it('el fondo es el color elegido, o el propio del avatar', () => {
    const avatar = avatarById('de-hecho')
    expect(avatarFill(avatar, 'menta')).toBe('var(--tp-mint)')
    expect(avatarFill(avatar, null)).toBe(avatar.fill)
    expect(avatarFill(avatar, 'rojo')).toBe(avatar.fill)
  })
})

describe('«Guardados» y «Buscar usuarios» en el sitio', () => {
  it('las colecciones viven en /colecciones/', () => {
    expect(userListPath('ana', 'l1')).toBe('/perfil/ana/colecciones/l1')
  })

  it('la búsqueda pide al menos 2 caracteres e ignora la @ inicial', () => {
    expect(userQuery('')).toBe('')
    expect(userQuery(' a ')).toBe('')
    expect(userQuery('@a')).toBe('')
    expect(userQuery('@an')).toBe('an')
    expect(userQuery('  Beto ')).toBe('Beto')
  })
})

describe('Marcos del avatar', () => {
  it('el sitio y el servidor usan los mismos marcos y puntos', async () => {
    const site = await import('../../../src/lib/frames.js')
    const server = await import('../lib/levels.js')
    expect(site.FRAMES.map(({ id, name, min }) => ({ id, name, min }))).toEqual(server.FRAMES.map(({ id, name, min }) => ({ id, name, min })))
    expect(site.POINTS).toEqual(server.POINTS)
    expect(site.DAILY_CAP).toBe(server.DAILY_CAP)
  })

  it('solo cuenta lo aceptado; el marco elegido vale si se alcanza', async () => {
    const { pointsFrom, levelView, frameOf } = await import('../lib/levels.js')
    expect(pointsFrom({ solved: 500, comments: 300 })).toBe(0)
    expect(pointsFrom({ contributions: 2, solutions: 1, suggestions: 3 })).toBe(115)
    expect(levelView(115)).toMatchObject({ frame: 'bronce', unlocked: ['lapiz', 'bronce'], next: { id: 'plata', remaining: 385 }, pending: 0, dailyCap: 90 })
    expect(levelView(660)).toMatchObject({ frame: 'plata', next: { id: 'oro', remaining: 340 } })
    expect(levelView(1999).next).toMatchObject({ id: 'olimpico', remaining: 1 })
    expect(levelView(2000).next).toBeNull()
    expect(levelView(120, null, 540).pending).toBe(540)
    expect(frameOf({ points: 40, frame: 'oro' })).toBe('lapiz')
    expect(frameOf({ points: 300, frame: 'bronce' })).toBe('bronce')
    expect(frameOf({})).toBe('lapiz')
  })
})

describe('Tope diario de puntos', () => {
  // 12:00 in Mexico City (UTC−6) on the given day of November 2026.
  const noon = (day) => new Date(Date.UTC(2026, 10, day, 18))

  it('acredita hasta 90 al día y lo demás queda en camino', async () => {
    const { creditPoints, pointEvents } = await import('../lib/levels.js')
    // The case that started this: 1 problem approved one day, 21 the next.
    const events = pointEvents({ contributions: [noon(27), ...Array(21).fill(noon(28))] })
    expect(creditPoints(events, noon(28))).toEqual({ credited: 120, pending: 540 })
    expect(creditPoints(events, noon(29))).toEqual({ credited: 210, pending: 450 })
    expect(creditPoints(events, new Date(Date.UTC(2026, 11, 4, 18)))).toEqual({ credited: 660, pending: 0 })
  })

  it('cuenta los días en hora de Ciudad de México, salta días vacíos y una fecha futura cuenta hoy', async () => {
    const { creditPoints } = await import('../lib/levels.js')
    // 23:30 on the 27th in Mexico City is already the 28th in UTC.
    const late = new Date(Date.UTC(2026, 10, 28, 5, 30))
    expect(creditPoints([{ points: 90, at: late }, { points: 90, at: noon(27) }], noon(27))).toEqual({ credited: 90, pending: 90 })
    expect(creditPoints([{ points: 30, at: noon(1) }, { points: 30, at: noon(20) }], noon(25))).toEqual({ credited: 60, pending: 0 })
    expect(creditPoints([{ points: 30, at: noon(30) }], noon(25))).toEqual({ credited: 30, pending: 0 })
    expect(creditPoints([{ points: -5, at: noon(1) }, { points: NaN, at: noon(1) }], noon(25))).toEqual({ credited: 0, pending: 0 })
    expect(creditPoints([], noon(25))).toEqual({ credited: 0, pending: 0 })
  })
})
