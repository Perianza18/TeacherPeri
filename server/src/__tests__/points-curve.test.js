import { describe, it, expect } from 'vitest'
import request from 'supertest'
import mongoose from 'mongoose'
import app from '../app.js'
import Flag from '../models/Flag.js'
import ProblemSubmission from '../models/ProblemSubmission.js'
import SolutionProposal from '../models/SolutionProposal.js'
import User from '../models/User.js'
import { account, content } from './profile-helpers.js'

describe('Curva de puntos', () => {
  it('suma todo lo aceptado, sin tope al día, y no cuenta repetidos', async () => {
    const { problem, other } = await content()
    const ana = await account('ana')
    const now = new Date()
    // Accepted work stored straight in the database (the review flow has its own tests).
    // Five problems accepted the same day: 150 points, all of them.
    await ProblemSubmission.collection.insertMany(Array.from({ length: 5 }, () => ({
      problem: new mongoose.Types.ObjectId(), author: ana.user._id, kind: 'create', status: 'approved', reviewedAt: now, enunciado: 'x',
    })))
    // Two accepted solutions to the same problem: only one counts (+25).
    await SolutionProposal.collection.insertMany([0, 1].map(() => ({ problem: problem._id, author: ana.user._id, status: 'approved', reviewedAt: now, body: 'x' })))
    // Two applied corrections on the same page: only one counts (+10).
    await Flag.collection.insertMany([0, 1].map(() => ({ targetType: 'problem', target: other._id, reporter: ana.user._id, status: 'resolved', handledAt: now, message: 'x' })))

    const profile = await request(app).get('/api/profiles/ana')
    expect(profile.body.level).toMatchObject({ points: 185, frame: 'bronce', next: { id: 'plata', remaining: 315 } })
    expect(profile.body.stats.solutions).toBe(1)
    expect((await User.findById(ana.user._id).lean()).points).toBe(185)
  })
})
