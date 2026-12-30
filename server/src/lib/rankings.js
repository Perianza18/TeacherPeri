// Rankings (/rankings): who contributed the most this week («Esta semana»)
// and in the last 30 days («Este mes»), in two
// rankings — «Problemas» (published problems they proposed, by approval date)
// and «Soluciones» (accepted solutions, by review date). Weeks run Monday to
// Sunday in Mexico City time. Eligibility uses the account's current role
// and the ranking preference that applies to it.
//
// «Este mes» is a rolling window, so it never empties on the 1st, and it has
// no prize. When a week ends, its top 3 in each ranking win, for the following week, a
// champion frame they may choose to wear (no points).
// That happens the first time anything asks after the week ends
// (closeFinishedWeeks), and only once per week: awards are stored
// (WeeklyAward), so later changes never move them.
//
// Ties: with the same count, the higher place goes to whoever SENT what counts
// first, i.e. whose last counted item was submitted earliest (they reached
// that count first). Sent = when the problem or solution was created (a new
// problem exists as a draft from the moment it is sent), not when the team
// approved it. Then the earliest first item, then username: every place is
// distinct and the order is always the same.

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
export const RANKING_PERIODS = Object.freeze(['week', 'month'])
export const RANKING_SIZE = 10
const DAY_MS = 86400e3
const WEEK_MS = 7 * DAY_MS
const MONTH_DAYS = 30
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

// Midnight in Mexico City at the start of the day that contains `now`.
function dayStart(now) {
  const local = new Date(now.getTime() - 6 * 3600e3)
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate(), 6, 0, 0))
}

// The current week, or the last 30 whole days in Mexico City, today included.
export function periodRange(period, now = new Date()) {
  if (period === 'month') {
    const to = new Date(dayStart(now).getTime() + DAY_MS)
    return { from: new Date(to.getTime() - MONTH_DAYS * DAY_MS), to }
  }
  const start = rankingWeekStart(now)
  return { from: start, to: endOfWeek(start) }
}

async function countBy(model, match, field) {
  const rows = await model.aggregate([{ $match: match }, {
    $group: { _id: `$${field}`, n: { $sum: 1 }, lastSent: { $max: '$createdAt' }, firstSent: { $min: '$createdAt' } },
  }])
  return new Map(rows.filter((row) => row._id).map((row) => [String(row._id), { value: row.n, lastSent: row.lastSent, firstSent: row.firstSent }]))
}

// userId → { value: how many in [from, to), lastSent, firstSent } (when the
// counted items were sent; see «Ties» above).
export function rankingValues(type, { from, to }) {
  const within = (field) => ({ [field]: { $gte: from, $lt: to } })
  if (type === 'solutions') return countBy(SolutionProposal, { status: 'approved', ...within('reviewedAt') }, 'author')
  return countBy(Problem, { author: { $ne: null }, ...publishedOrLegacyProblemQuery(), ...within('approvedAt') }, 'author')
}

export function rankingExclusion(user) {
  if (roleOf(user) !== 'user') return user?.teamRankingIncluded === false ? 'team' : null
  return user?.hideFromRankings ? 'hidden' : null
}

const time = (date) => (date ? new Date(date).getTime() : Infinity)

// Biggest count first; a tie goes to whoever sent first (see «Ties» above).
export const compareRows = (a, b) => b.value - a.value
  || time(a.lastSent) - time(b.lastSent)
  || time(a.firstSent) - time(b.firstSent)
  || a.user.username.localeCompare(b.user.username)
  || String(a.user._id).localeCompare(String(b.user._id))

// The ordered ranking: [{ rank, value, user }], biggest first; ties are broken
// by compareRows, so places are 1, 2, 3, … and never shared.
export async function ranking(type, range, { fields = 'username role' } = {}) {
  return rankingRows(await rankingValues(type, range), fields)
}

async function rankingRows(values, fields) {
  const ids = [...values.keys()]
  const users = ids.length ? await User.find({ _id: { $in: ids } }).select(`${fields} role hideFromRankings teamRankingIncluded`).lean() : []
  const rows = users.filter((user) => !rankingExclusion(user))
    .map((user) => ({ user, ...values.get(String(user._id)) }))
    .filter((row) => row.value > 0)
    .sort(compareRows)
  return rows.map(({ user, value }, index) => ({ user, value, rank: index + 1 }))
}

// Cache contribution counts. Read account eligibility live on every request.
const CACHE_MS = 60 * 1000
const cache = new Map()
export const clearRankingCache = () => cache.clear()

export async function cachedRanking(type, period, fields, now = new Date()) {
  const range = periodRange(period, now)
  const key = `${type}|${period}|${range.from.toISOString()}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < CACHE_MS) return rankingRows(hit.values, fields)
  const values = await rankingValues(type, range)
  cache.set(key, { at: Date.now(), values })
  return rankingRows(values, fields)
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
        link: '/rankings?periodo=mes',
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
