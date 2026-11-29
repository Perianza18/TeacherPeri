// Points and avatar frames («marcos»). Only what the team reviews and accepts
// earns points, so nobody climbs by pressing «Resuelto» or posting comments:
// an accepted problem, an accepted solution, an applied suggestion.
// lib/badges.js counts them and stores the total on the User (`points`); the
// site draws the frames (src/lib/frames.js keeps the same ids and thresholds).
//
// So nobody climbs to the top in one day (a batch of approvals used to be
// enough), at most DAILY_CAP points are credited per day (Mexico City). What
// goes over is not lost: it waits «en camino» and is credited on the next
// days, DAILY_CAP a day. Weekly podium prizes are added on top, uncapped.

export const POINTS = Object.freeze({ contributions: 30, solutions: 25, suggestions: 10 })
export const DAILY_CAP = 90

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

// dates: { contributions: [Date], solutions: [Date], … } (lib/badges.js
// activityDates) → [{ points, at }], one per item that earns points.
export const pointEvents = (dates = {}) => Object.entries(POINTS).flatMap(([key, points]) => (dates[key] ?? []).map((at) => ({ points, at })))

const DAY_MS = 86400e3
// Days since the epoch in Mexico City (UTC−6, no daylight saving since 2022).
const dayOf = (date) => Math.floor((new Date(date).getTime() - 6 * 3600e3) / DAY_MS)
// The day a stored total was worked out, as YYYY-MM-DD in Mexico City.
export const pointsDayOf = (now = new Date()) => new Date(dayOf(now) * DAY_MS).toISOString().slice(0, 10)

// Credits the events day by day, at most `cap` a day; what goes over carries
// to the next days. Returns what is credited by `now` and what still waits.
export function creditPoints(events = [], now = new Date(), cap = DAILY_CAP) {
  const today = dayOf(now)
  const perDay = new Map()
  for (const { points, at } of events) {
    if (!(Number.isFinite(points) && points > 0)) continue
    const day = Math.min(today, Number.isFinite(dayOf(at ?? now)) ? dayOf(at ?? now) : today)
    perDay.set(day, (perDay.get(day) ?? 0) + points)
  }
  const days = [...perDay.keys()].sort((a, b) => a - b)
  let credited = 0
  let waiting = 0
  let index = 0
  let day = days[0]
  while (day !== undefined && day <= today) {
    while (index < days.length && days[index] <= day) waiting += perDay.get(days[index++])
    const take = Math.min(cap, waiting)
    credited += take
    waiting -= take
    // Nothing waiting: jump to the next day with points.
    day = waiting > 0 ? day + 1 : days[index]
  }
  return { credited, pending: waiting }
}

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
// given separately because buying is in lib/profile.js), the points still
// «en camino» (over the daily cap), the current best frame and how far the
// next one is.
export function levelView(points, balance = null, pending = 0) {
  const p = safePoints(points)
  const current = topFrame(p)
  const next = FRAMES.find((frame) => frame.min > p) ?? null
  return {
    points: p,
    balance: balance ?? p,
    pending: safePoints(pending),
    dailyCap: DAILY_CAP,
    frame: current.id,
    unlocked: FRAMES.filter((frame) => p >= frame.min).map((frame) => frame.id),
    next: next ? { id: next.id, name: next.name, min: next.min, remaining: next.min - p } : null,
  }
}
