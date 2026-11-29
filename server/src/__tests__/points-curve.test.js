import { describe, it, expect } from 'vitest'
import request from 'supertest'
import mongoose from 'mongoose'
import app from '../app.js'
import Flag from '../models/Flag.js'
import ProblemSubmission from '../models/ProblemSubmission.js'
import SolutionProposal from '../models/SolutionProposal.js'
import User from '../models/User.js'
import { pointsDayOf } from '../lib/levels.js'
import { account, as, content } from './profile-helpers.js'

const DAY = 86400e3

// Accepted work stored straight in the database (the review flow has its own tests).
async function acceptedWork(userId, { problem, other }) {
  const now = new Date()
  const yesterday = new Date(now.getTime() - DAY)
  // Five problems accepted today: 150 points.
  await ProblemSubmission.collection.insertMany(Array.from({ length: 5 }, () => ({
    problem: new mongoose.Types.ObjectId(), author: userId, kind: 'create', status: 'approved', reviewedAt: now, enunciado: 'x',
  })))
  // Two accepted solutions to the same problem today: only one counts (+25).
  await SolutionProposal.collection.insertMany([0, 1].map(() => ({ problem: problem._id, author: userId, status: 'approved', reviewedAt: now, body: 'x' })))
  // Two applied corrections on the same page yesterday: only one counts (+10).
  await Flag.collection.insertMany([0, 1].map(() => ({ targetType: 'problem', target: other._id, reporter: userId, status: 'resolved', handledAt: yesterday, message: 'x' })))
}

describe('Curva de puntos', () => {
  it('acredita hasta 90 al día, deja el resto en camino y no cuenta repetidos', async () => {
    const work = await content()
    const ana = await account('ana')
    await acceptedWork(ana.user._id, work)

    const profile = await request(app).get('/api/profiles/ana')
    // Yesterday 10, today 175 of which 90 are credited.
    expect(profile.body.level).toMatchObject({ points: 100, pending: 85, dailyCap: 90, frame: 'bronce', next: { id: 'plata', remaining: 400 } })
    expect(profile.body.stats.solutions).toBe(1)
    expect(await User.findById(ana.user._id).lean()).toMatchObject({ points: 100, pointsDay: pointsDayOf() })
  })

  it('GET /api/auth/me pone al día los puntos guardados una vez al día', async () => {
    const work = await content()
    const ana = await account('ana')
    await acceptedWork(ana.user._id, work)

    // A total from the old curve, worked out on another day: recalculated.
    await User.updateOne({ _id: ana.user._id }, { points: 660, pointsDay: '2000-01-01' })
    const me = await request(app).get('/api/auth/me').set(as(ana.token))
    expect(me.body.user.frame).toBe('bronce')
    expect(await User.findById(ana.user._id).lean()).toMatchObject({ points: 100, pointsDay: pointsDayOf() })

    // Already worked out today: no recount on every page load.
    await User.updateOne({ _id: ana.user._id }, { points: 660 })
    expect((await request(app).get('/api/auth/me').set(as(ana.token))).body.user.frame).toBe('plata')
  })
})
