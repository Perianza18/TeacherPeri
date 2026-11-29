// Weekly rankings (/rankings): who contributed the most this week, in two
// rankings — «Problemas» (published problems they proposed, by approval date)
// and «Soluciones» (accepted solutions, by review date). Weeks run Monday to
// Sunday in Mexico City time. The team (editors and admins) and anyone who
// chose «No aparecer en los rankings» are left out.
//
// When a week ends, its top 3 in each ranking win, for the following week, a
// champion frame they may choose to wear (no points).
// That happens the first time anything asks after the week ends
// (closeFinishedWeeks), and only once per week: awards are stored
// (WeeklyAward), so later changes never move them.

import Notification from '../models/Notification.js'
import Problem from '../models/Problem.js'
import SolutionProposal from '../models/SolutionProposal.js'
import User from '../models/User.js'
import WeeklyAward from '../models/WeeklyAward.js'
import WeeklyClose from '../models/WeeklyClose.js'
import { publishedOrLegacyProblemQuery } from '../models/content.js'
import { championFrameFor } from './levels.js'
import { roleOf } from './permissions.js'

export const RANKING_TYPES = Object.freeze(['problems', 'solutions'])
export const RANKING_PERIODS = Object.freeze(['week', 'last'])
export const RANKING_SIZE = 10
const WEEK_MS = 7 * 86400e3
const LABELS = { problems: 'Problemas', solutions: 'Soluciones' }

// Monday 00:00 of the week that contains `now`, in Mexico City (UTC−6, no
// daylight saving since 2022).
export function weekStart(now = new Date()) {
  const local = new Date(now.getTime() - 6 * 3600e3)
  const back = (local.getUTCDay() + 6) % 7
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() - back, 6, 0, 0))
}
// Weeks before this one are never closed (the rankings started then).
export const FIRST_WEEK = new Date('2026-11-23T06:00:00.000Z')

// One extended ranking period; the end is exclusive (Monday midnight in Mexico City).
const EXTENDED_WEEK = { from: FIRST_WEEK, to: new Date('2026-12-07T06:00:00.000Z') }
const endOfWeek = (start) => start.getTime() === EXTENDED_WEEK.from.getTime() ? EXTENDED_WEEK.to : new Date(start.getTime() + WEEK_MS)
const rankingWeekStart = (now) => now >= EXTENDED_WEEK.from && now < EXTENDED_WEEK.to ? EXTENDED_WEEK.from : weekStart(now)

export function periodRange(period, now = new Date()) {
  const start = rankingWeekStart(now)
  if (period !== 'last') return { from: start, to: endOfWeek(start) }
  const previous = start.getTime() === EXTENDED_WEEK.to.getTime() ? EXTENDED_WEEK.from : new Date(start.getTime() - WEEK_MS)
  return { from: previous, to: start }
}

async function countBy(model, match, field) {
  const rows = await model.aggregate([{ $match: match }, { $group: { _id: `$${field}`, n: { $sum: 1 } } }])
  return new Map(rows.filter((row) => row._id).map((row) => [String(row._id), row.n]))
}

// userId → how many in [from, to).
export function rankingValues(type, { from, to }) {
  const within = (field) => ({ [field]: { $gte: from, $lt: to } })
  if (type === 'solutions') return countBy(SolutionProposal, { status: 'approved', ...within('reviewedAt') }, 'author')
  return countBy(Problem, { author: { $ne: null }, ...publishedOrLegacyProblemQuery(), ...within('approvedAt') }, 'author')
}

const eligible = (user) => user && !user.hideFromRankings && !['editor', 'admin'].includes(roleOf(user))

// The ordered ranking: [{ rank, value, user }], biggest first; equal values
// share a rank (1, 2, 2, 4) and are ordered by username.
export async function ranking(type, range, { fields = 'username role' } = {}) {
  const values = await rankingValues(type, range)
  const ids = [...values.keys()]
  const users = ids.length ? await User.find({ _id: { $in: ids } }).select(`${fields} hideFromRankings`).lean() : []
  const rows = users.filter(eligible).map((user) => ({ user, value: values.get(String(user._id)) })).filter((row) => row.value > 0)
  rows.sort((a, b) => b.value - a.value || a.user.username.localeCompare(b.user.username))
  let rank = 0
  return rows.map((row, index) => {
    if (index === 0 || row.value !== rows[index - 1].value) rank = index + 1
    return { ...row, rank }
  })
}

// Rankings are recomputed at most once a minute; hiding yourself clears them.
const CACHE_MS = 60 * 1000
const cache = new Map()
export const clearRankingCache = () => cache.clear()

export async function cachedRanking(type, period, fields, now = new Date()) {
  const range = periodRange(period, now)
  const key = `${type}|${range.from.toISOString()}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.rows
  const rows = await ranking(type, range, { fields })
  cache.set(key, { at: Date.now(), rows })
  return rows
}

const dayLabel = (date) => new Date(date.getTime() - 6 * 3600e3).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', timeZone: 'UTC' })

// Award one finished week: store each podium place once, and only for a place
// stored now, notify the person. The champion frame is given only for the
// most recent finished week (it lasts the current week).
async function closeWeek(week, now) {
  const end = endOfWeek(week)
  const until = new Date(end.getTime() + WEEK_MS)
  const giveFrame = until > now
  const best = new Map()
  for (const type of RANKING_TYPES) {
    const rows = (await ranking(type, { from: week, to: end })).filter((row) => row.rank <= 3)
    for (const row of rows) {
      const result = await WeeklyAward.updateOne(
        { week, type, user: row.user._id },
        { $setOnInsert: { week, type, user: row.user._id, rank: row.rank, value: row.value } },
        { upsert: true },
      )
      if (!result.upsertedCount) continue
      const id = String(row.user._id)
      if (!best.has(id) || best.get(id).rank > row.rank) best.set(id, { rank: row.rank, user: row.user })
      await Notification.create({
        user: row.user._id,
        type: 'weekly-award',
        link: '/rankings?semana=pasada',
        message: `¡Quedaste en ${row.rank}.º lugar de ${LABELS[type]} de la semana!${giveFrame ? ` Ganaste el marco de campeón hasta el ${dayLabel(new Date(until.getTime() - 1))}: póntelo en «Editar perfil».` : ''}`,
      })
    }
  }
  if (giveFrame) {
    for (const { rank, user } of best.values()) await User.updateOne({ _id: user._id }, { $set: { championFrame: { id: championFrameFor(rank), until } } })
  }
  await WeeklyClose.updateOne({ week }, { $setOnInsert: { week } }, { upsert: true })
}

let closedThrough = null
export const forgetClosedWeeks = () => { closedThrough = null }

// Close every finished week that is not closed yet (normally just last week).
export async function closeFinishedWeeks(now = new Date(), { firstWeek = FIRST_WEEK } = {}) {
  const current = rankingWeekStart(now)
  if (closedThrough && closedThrough.getTime() === current.getTime()) return
  const closed = new Set((await WeeklyClose.find({ week: { $gte: firstWeek, $lt: current } }).select('week').lean()).map((row) => row.week.getTime()))
  for (let week = firstWeek; week < current; week = endOfWeek(week)) {
    if (!closed.has(week.getTime())) await closeWeek(week, now)
  }
  closedThrough = current
  clearRankingCache()
}
