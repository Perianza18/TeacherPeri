// GET /api/rankings?type=problems|solutions&period=week|last
//
// Public. This week's ranking (live) or last week's (closed; its podium won
// the champion frame). The top RANKING_SIZE people, each with their public
// card (username, avatar, frame) and, for a signed-in viewer, whether they
// follow them; `me` is the viewer's own place (null rank when they are not
// in it, with the reason: on the team, hidden, or nothing counted yet).
// Asking also closes any finished week (lib/rankings.js closeFinishedWeeks).

import { Router } from 'express'
import Follow from '../models/Follow.js'
import User from '../models/User.js'
import { optionalAuth } from '../middleware/optionalAuth.js'
import { roleOf } from '../lib/permissions.js'
import { RANKING_PERIODS, RANKING_SIZE, RANKING_TYPES, cachedRanking, closeFinishedWeeks, periodRange } from '../lib/rankings.js'
import { PERSON_FIELDS, personView } from './profiles.routes.js'

const router = Router()

router.get('/', optionalAuth, async (req, res) => {
  const type = RANKING_TYPES.includes(req.query.type) ? req.query.type : 'problems'
  const period = RANKING_PERIODS.includes(req.query.period) ? req.query.period : 'week'
  await closeFinishedWeeks()
  const range = periodRange(period)
  const rows = await cachedRanking(type, period, PERSON_FIELDS)
  const top = rows.slice(0, RANKING_SIZE)
  const ids = top.map((row) => row.user._id)
  const follows = req.userId && ids.length ? await Follow.find({ follower: req.userId, followee: { $in: ids } }).select('followee').lean() : []
  const following = new Set(follows.map((f) => String(f.followee)))

  let me = null
  if (req.userId) {
    const mine = rows.find((row) => String(row.user._id) === String(req.userId))
    if (mine) me = { rank: mine.rank, value: mine.value, of: rows.length }
    else {
      const user = await User.findById(req.userId).select('role hideFromRankings').lean()
      const reason = ['editor', 'admin'].includes(roleOf(user)) ? 'team' : user?.hideFromRankings ? 'hidden' : 'none'
      me = { rank: null, value: 0, of: rows.length, reason }
    }
  }

  res.json({
    type,
    period,
    from: range.from,
    to: range.to,
    total: rows.length,
    items: top.map((row) => ({
      rank: row.rank,
      value: row.value,
      user: personView(row.user),
      isMe: Boolean(req.userId) && String(row.user._id) === String(req.userId),
      isFollowing: following.has(String(row.user._id)),
    })),
    me,
  })
})

export default router
