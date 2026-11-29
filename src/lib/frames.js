// Avatar frames («marcos») that go up with points. Same ids and thresholds as
// server/src/lib/levels.js, which decides who has which (a unit test checks
// they match). Only what the team accepted earns points.

export const POINTS = Object.freeze({ contributions: 30, solutions: 25, suggestions: 10 })
// At most this many points are credited per day; the rest wait «en camino».
export const DAILY_CAP = 90

export const POINT_RULES = Object.freeze([
  { key: 'contributions', label: 'Problema propuesto y aceptado' },
  { key: 'solutions', label: 'Solución aceptada (una por problema)' },
  { key: 'suggestions', label: 'Corrección aplicada (una por página)' },
])

export const FRAMES = Object.freeze([
  { id: 'lapiz', name: 'Lápiz', min: 0 },
  { id: 'bronce', name: 'Bronce', min: 50 },
  { id: 'plata', name: 'Plata', min: 200 },
  { id: 'oro', name: 'Oro', min: 600 },
  { id: 'olimpico', name: 'Olímpico', min: 1500 },
])

// Won on the weekly podium (Rankings), worn for the following week if they choose.
export const CHAMPION_FRAMES = Object.freeze([
  { id: 'campeon-oro', name: 'Campeón · 1.er lugar', rank: 1 },
  { id: 'campeon-plata', name: 'Campeón · 2.º lugar', rank: 2 },
  { id: 'campeon-bronce', name: 'Campeón · 3.er lugar', rank: 3 },
])

export const frameById = (id) => FRAMES.find((frame) => frame.id === id) ?? CHAMPION_FRAMES.find((frame) => frame.id === id) ?? FRAMES[0]
