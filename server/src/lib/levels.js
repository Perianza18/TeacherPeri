// Points and avatar frames («marcos»). Only what the team reviews and accepts
// earns points, so nobody climbs by pressing «Resuelto» or posting comments:
// an accepted problem, an accepted solution, an applied suggestion.
// lib/badges.js counts them and stores the total on the User (`points`); the
// site draws the frames (src/lib/frames.js keeps the same ids and thresholds).

export const POINTS = Object.freeze({ contributions: 30, solutions: 25, suggestions: 10 })

// From the plain ink ring to the olympic one. `min` is the points needed.
export const FRAMES = Object.freeze([
  { id: 'lapiz', name: 'Lápiz', min: 0 },
  { id: 'bronce', name: 'Bronce', min: 100 },
  { id: 'plata', name: 'Plata', min: 500 },
  { id: 'oro', name: 'Oro', min: 1000 },
  { id: 'olimpico', name: 'Olímpico', min: 2000 },
])
// Champion frames: the weekly podium (lib/rankings.js) earns one for the
// following week; the person may choose to wear it in «Editar perfil».
export const CHAMPION_FRAMES = Object.freeze([
  { id: 'campeon-oro', name: 'Campeón · 1.er lugar', rank: 1 },
  { id: 'campeon-plata', name: 'Campeón · 2.º lugar', rank: 2 },
  { id: 'campeon-bronce', name: 'Campeón · 3.er lugar', rank: 3 },
])
export const CHAMPION_FRAME_IDS = Object.freeze(CHAMPION_FRAMES.map((frame) => frame.id))
export const championFrameFor = (rank) => CHAMPION_FRAMES.find((frame) => frame.rank === rank)?.id ?? null
export const FRAME_IDS = Object.freeze([...FRAMES.map((frame) => frame.id), ...CHAMPION_FRAME_IDS])

// The champion frame someone holds right now, or null once it expired.
export function activeChampionFrame(user, now = new Date()) {
  const held = user?.championFrame
  return held?.id && held.until && new Date(held.until) > now ? held.id : null
}

// counts: { contributions, solutions, suggestions, … } → total points.
export const pointsFrom = (counts = {}) => Object.entries(POINTS).reduce((sum, [key, value]) => sum + value * (counts[key] ?? 0), 0)

const safePoints = (points) => (Number.isFinite(points) && points > 0 ? points : 0)

// The best frame those points reach.
export function topFrame(points) {
  const p = safePoints(points)
  return [...FRAMES].reverse().find((frame) => p >= frame.min)
}

export const isUnlocked = (frameId, points) => {
  const frame = FRAMES.find((f) => f.id === frameId)
  return Boolean(frame) && safePoints(points) >= frame.min
}

// Whether someone may wear this frame now: a level frame they reach, or the
// champion frame they hold this week.
export const canWearFrame = (user, frameId, now = new Date()) => (CHAMPION_FRAME_IDS.includes(frameId)
  ? activeChampionFrame(user, now) === frameId
  : isUnlocked(frameId, user?.points))

// The frame a person shows: the one they chose in «Editar perfil» if they
// may still wear it, otherwise their best level frame.
export function frameOf(user, now = new Date()) {
  return user?.frame && canWearFrame(user, user.frame, now) ? user.frame : topFrame(user?.points).id
}

// For Mi Espacio: points, what is left to spend on avatars (`balance`,
// given separately because buying is in lib/profile.js), the current best
// frame and how far the next one is.
export function levelView(points, balance = null) {
  const p = safePoints(points)
  const current = topFrame(p)
  const next = FRAMES.find((frame) => frame.min > p) ?? null
  return {
    points: p,
    balance: balance ?? p,
    frame: current.id,
    unlocked: FRAMES.filter((frame) => p >= frame.min).map((frame) => frame.id),
    next: next ? { id: next.id, name: next.name, min: next.min, remaining: next.min - p } : null,
  }
}
