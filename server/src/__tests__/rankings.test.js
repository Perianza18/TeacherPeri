import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest'
import request from 'supertest'
import app from '../app.js'
import Notification from '../models/Notification.js'
import Problem from '../models/Problem.js'
import SolutionProposal from '../models/SolutionProposal.js'
import User from '../models/User.js'
import WeeklyAward from '../models/WeeklyAward.js'
import WeeklyClose from '../models/WeeklyClose.js'
import { cachedRanking, clearRankingCache, closeFinishedWeeks, forgetClosedWeeks, weekStart } from '../lib/rankings.js'
import { account, as, content } from './profile-helpers.js'

const legacy = { año: '2024', tema: 'Álgebra', tipo: 'Colección interna', dificultad: 'Media' }
const BODY = 'Una solución con suficiente detalle para contar.'
const DAY = 86400e3
const thisWeek = () => weekStart()
const lastWeek = () => new Date(weekStart().getTime() - 7 * DAY)
const get = (query, token) => {
  const req = request(app).get(`/api/rankings${query}`)
  return token ? req.set(as(token)) : req
}

let n = 0
async function problemBy(user, approvedAt = new Date()) {
  n += 1
  return Problem.create({ codigo: `R-${n}`, titulo: `R${n}`, enunciado: 'Enunciado.', ...legacy, author: user._id, publicationStatus: 'published', approvedAt })
}
const solutionBy = (user, problem, reviewedAt = new Date()) => SolutionProposal.create({ problem: problem._id, author: user._id, body: BODY, status: 'approved', reviewedAt })

beforeEach(() => { clearRankingCache(); forgetClosedWeeks() })
afterEach(() => { vi.useRealTimers() })

// Tests that read «today» run on a fixed, normal Wednesday, so they don't
// depend on the calendar (the extended week 23 Nov – 7 Dec 2026 is longer).
const onNormalWeek = () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-13T18:00:00.000Z'))
}

describe('Rankings semanales', () => {
  it('Problemas y Soluciones de esta semana; en un empate va antes quien envió primero; lo de otras semanas no cuenta', async () => {
    onNormalWeek()
    const { problem } = await content()
    const ana = await account('ana')
    const beto = await account('beto')
    const caro = await account('caro')
    await problemBy(ana.user)
    await problemBy(ana.user)
    await problemBy(beto.user)
    await problemBy(caro.user)
    await problemBy(caro.user, new Date(thisWeek().getTime() - DAY)) // last week
    await solutionBy(beto.user, problem)
    await request(app).put(`/api/problems/${problem._id}/solved`).set(as(ana.token))

    const res = await get('')
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ type: 'problems', period: 'week', total: 3, me: null })
    expect(new Date(res.body.from).getTime()).toBe(thisWeek().getTime())
    expect(res.body.items.map((i) => [i.rank, i.user.username, i.value])).toEqual([[1, 'ana', 2], [2, 'beto', 1], [3, 'caro', 1]])
    expect((await get('?type=solutions')).body.items.map((i) => i.user.username)).toEqual(['beto'])
    expect((await get('?type=points&period=all')).body).toMatchObject({ type: 'problems', period: 'week' })
    expect((await get('?period=last')).body).toMatchObject({ period: 'week' })
  })

  it('«Este mes»: los últimos 30 días, aunque cambie el mes, con las mismas reglas de quién aparece', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2027-01-01T18:00:00.000Z'))
    const { problem } = await content()
    const ana = await account('ana')
    const beto = await account('beto')
    const caro = await account('caro')
    await problemBy(ana.user, new Date('2026-12-03T06:00:00Z')) // first moment that counts
    await problemBy(ana.user, new Date('2027-01-01T12:00:00Z'))
    await problemBy(beto.user, new Date('2026-12-20T12:00:00Z'))
    await problemBy(beto.user, new Date('2026-12-03T05:59:59Z')) // 31 days ago
    await problemBy(caro.user, new Date('2026-12-20T12:00:00Z'))
    await solutionBy(caro.user, problem, new Date('2026-12-10T12:00:00Z'))
    await User.updateOne({ _id: caro.user._id }, { hideFromRankings: true })

    const month = await get('?period=month')
    expect(month.body).toMatchObject({ period: 'month', from: '2026-12-03T06:00:00.000Z', to: '2027-01-02T06:00:00.000Z' })
    expect(month.body.items.map((i) => [i.user.username, i.value])).toEqual([['ana', 2], ['beto', 1]])
    expect((await get('?period=month', caro.token)).body.me).toMatchObject({ rank: null, reason: 'hidden' })
    expect((await get('?period=month&type=solutions')).body.items).toEqual([])
    expect((await get('?period=week')).body.items.map((i) => [i.user.username, i.value])).toEqual([['ana', 1]])
  })

  it('al cerrar la semana: el top 3 de cada ranking gana aviso y marco de campeón para la siguiente (sin puntos), una sola vez', async () => {
    onNormalWeek()
    const { problem } = await content()
    const ana = await account('ana')
    const beto = await account('beto')
    const caro = await account('caro')
    const dani = await account('dani')
    const at = new Date(lastWeek().getTime() + DAY)
    for (let i = 0; i < 3; i += 1) await problemBy(ana.user, at)
    await problemBy(beto.user, at)
    await problemBy(beto.user, at)
    await problemBy(caro.user, at)
    await problemBy(dani.user, new Date(at.getTime() - 8 * DAY)) // two weeks ago: never counted
    await solutionBy(caro.user, problem, at)

    await closeFinishedWeeks(new Date(), { firstWeek: lastWeek() })
    forgetClosedWeeks()
    await closeFinishedWeeks(new Date(), { firstWeek: lastWeek() }) // a second run changes nothing

    const awards = await WeeklyAward.find().sort({ type: 1, rank: 1 }).populate('user', 'username').lean()
    expect(awards.map((a) => [a.type, a.rank, a.user.username])).toEqual([
      ['problems', 1, 'ana'], ['problems', 2, 'beto'], ['problems', 3, 'caro'], ['solutions', 1, 'caro'],
    ])
    const users = Object.fromEntries((await User.find().lean()).map((u) => [u.username, u]))
    // The prize is the frame only: no points.
    expect((await request(app).get('/api/profiles/ana')).body.level.points).toBe(0)
    expect((await request(app).get('/api/profiles/caro')).body.level.points).toBe(25) // only the accepted solution
    expect(users.caro.championFrame.id).toBe('campeon-oro') // her best place
    expect(users.beto.championFrame.id).toBe('campeon-plata')
    expect(users.ana.championFrame.until.getTime()).toBe(thisWeek().getTime() + 7 * DAY)
    expect(users.dani.championFrame).toBeFalsy()
    expect(await Notification.countDocuments({ type: 'weekly-award' })).toBe(4)

    expect((await Notification.findOne({ type: 'weekly-award' }).lean()).link).toBe('/rankings?periodo=mes')

    // The champion may choose to wear it; anyone else may not.
    expect((await request(app).put('/api/profiles/me').set(as(ana.token)).send({ frame: 'campeon-oro' })).status).toBe(200)
    expect((await request(app).put('/api/profiles/me').set(as(ana.token)).send({ frame: 'campeon-plata' })).status).toBe(403)
    expect((await request(app).put('/api/profiles/me').set(as(dani.token)).send({ frame: 'campeon-bronce' })).status).toBe(403)
    expect((await request(app).get('/api/profiles/ana')).body.frame).toBe('campeon-oro')
    expect((await request(app).get('/api/profiles/ana').set(as(ana.token))).body.championFrame.id).toBe('campeon-oro')

    // Once it expires, their level frame shows again.
    await User.updateOne({ _id: ana.user._id }, { 'championFrame.until': new Date(Date.now() - 1000) })
    expect((await request(app).get('/api/profiles/ana')).body.frame).toBe('lapiz')
  })

  it('empate en puntos: gana quien envió antes (no quien fue aprobado antes ni el nombre), en el ranking, el podio y los premios', async () => {
    const { problem } = await content()
    const zoe = await account('zoe')
    const ana = await account('ana')
    const beto = await account('beto')
    // A fixed, normal week (Monday 4 to Sunday 10 January 2027), so the test
    // does not depend on today's date.
    const week = new Date('2027-01-04T06:00:00.000Z')
    const now = new Date('2027-01-12T12:00:00.000Z')
    const base = week.getTime() + DAY
    const sent = (hours) => new Date(base + hours * 3600e3)
    // createdAt is immutable in Mongoose, so set it on the raw collection.
    const sentAt = (model, doc, hours) => model.collection.updateOne({ _id: doc._id }, { $set: { createdAt: sent(hours) } })
    // Both have 2 problems. zoe sent both before ana sent her second one, even
    // though ana's were approved first and «ana» comes first alphabetically.
    await sentAt(Problem, await problemBy(ana.user, sent(10)), 0)
    await sentAt(Problem, await problemBy(ana.user, sent(11)), 5)
    await sentAt(Problem, await problemBy(zoe.user, sent(20)), 1)
    await sentAt(Problem, await problemBy(zoe.user, sent(21)), 2)
    await sentAt(Problem, await problemBy(beto.user, sent(12)), 3)
    // Solutions: one each; beto sent his first, though ana's was accepted first.
    await sentAt(SolutionProposal, await solutionBy(ana.user, problem, sent(30)), 8)
    await sentAt(SolutionProposal, await solutionBy(beto.user, problem, sent(31)), 7)

    const order = async (type) => (await cachedRanking(type, 'week', 'username role', new Date('2027-01-08T12:00:00.000Z'))).map((r) => [r.rank, r.user.username, r.value])
    const expected = [[1, 'zoe', 2], [2, 'ana', 2], [3, 'beto', 1]]
    expect(await order('problems')).toEqual(expected)
    expect(await order('solutions')).toEqual([[1, 'beto', 1], [2, 'ana', 1]])
    // Always the same order.
    for (let i = 0; i < 3; i += 1) { clearRankingCache(); expect(await order('problems')).toEqual(expected) }

    await closeFinishedWeeks(now, { firstWeek: week })
    const awards = await WeeklyAward.find({ type: 'problems' }).sort({ rank: 1 }).populate('user', 'username').lean()
    expect(awards.map((a) => [a.rank, a.user.username])).toEqual([[1, 'zoe'], [2, 'ana'], [3, 'beto']])
  })

  it('el equipo aparece por defecto; sus preferencias y las de usuarios se aplican sin perder estadísticas', async () => {
    const ana = await account('ana')
    const beto = await account('beto')
    const edith = await account('edith', 'editor')
    const admin = await account('admin', 'admin')
    await User.updateOne({ _id: edith.user._id }, { $unset: { teamRankingIncluded: 1 } })
    const { problem } = await content()
    await solutionBy(edith.user, problem)
    await solutionBy(admin.user, problem)
    await problemBy(ana.user)
    await problemBy(beto.user)
    await problemBy(beto.user)
    await problemBy(edith.user)

    const seen = await get('', ana.token)
    expect(seen.body.items.map((i) => i.user.username)).toEqual(['beto', 'ana', 'edith'])
    expect(seen.body.me).toEqual({ rank: 2, value: 1, of: 3 })
    expect(seen.body.items[1].isMe).toBe(true)
    expect((await get('?type=solutions')).body.items.map((i) => i.user.username).sort()).toEqual(['admin', 'edith'])
    const setRanking = (target, actor, included) => request(app).put(`/api/users/${target.user._id}/ranking`).set(as(actor.token)).send({ included })
    expect((await setRanking(edith, edith, false)).status).toBe(403)
    expect((await setRanking(ana, admin, false)).status).toBe(404)
    expect((await setRanking(edith, admin, 'false')).status).toBe(400)
    expect((await setRanking(edith, admin, false)).body.teamRankingIncluded).toBe(false)
    expect((await get('', edith.token)).body.me).toMatchObject({ rank: null, reason: 'team' })
    expect((await get('?type=solutions')).body.items.map((i) => i.user.username)).toEqual(['admin'])
    expect((await request(app).get('/api/profiles/edith')).body.stats.solutions).toBe(1)
    expect((await setRanking(edith, admin, true)).body.teamRankingIncluded).toBe(true)
    expect((await get('?type=solutions')).body.items).toHaveLength(2)
    expect((await setRanking(edith, admin, false)).status).toBe(200)

    await request(app).put('/api/profiles/beto/follow').set(as(ana.token))
    expect((await get('', ana.token)).body.items[0]).toMatchObject({ user: { username: 'beto' }, isFollowing: true })

    const hidden = await request(app).put('/api/profiles/me').set(as(beto.token)).send({ hideFromRankings: true })
    expect(hidden.body.hideFromRankings).toBe(true)
    expect((await get('')).body.items.map((i) => i.user.username)).toEqual(['ana'])
    expect((await get('', beto.token)).body.me).toMatchObject({ rank: null, reason: 'hidden' })
    expect((await request(app).put('/api/profiles/me').set(as(beto.token)).send({ hideFromRankings: 'si' })).status).toBe(400)
  })

  it('cierra el periodo extendido una sola vez y premia las dos semanas juntas', async () => {
    const ana = await account('ana')
    await problemBy(ana.user, new Date('2026-11-24T12:00:00Z'))
    await problemBy(ana.user, new Date('2026-12-02T12:00:00Z'))
    await closeFinishedWeeks(new Date('2026-11-30T06:00:00Z'))
    expect(await WeeklyClose.countDocuments()).toBe(0)
    expect(await WeeklyAward.countDocuments()).toBe(0)
    await closeFinishedWeeks(new Date('2026-12-07T06:00:00Z'))
    forgetClosedWeeks()
    await closeFinishedWeeks(new Date('2026-12-07T06:00:00Z'))
    const awards = await WeeklyAward.find().lean()
    expect(awards).toHaveLength(1)
    expect(awards[0].value).toBe(2)
    expect((await WeeklyClose.find().lean()).map((row) => row.week.toISOString())).toEqual(['2026-11-23T06:00:00.000Z'])
    expect((await User.findById(ana.user._id).lean()).championFrame.until.toISOString()).toBe('2026-12-14T06:00:00.000Z')
  })

  it('la semana empieza el lunes a las 0:00 de la Ciudad de México', () => {
    // Sunday 29 Nov 2026, 23:30 in Mexico City is still the week of Monday 23.
    expect(weekStart(new Date('2026-11-30T05:30:00Z')).toISOString()).toBe('2026-11-23T06:00:00.000Z')
    expect(weekStart(new Date('2026-11-30T06:00:00Z')).toISOString()).toBe('2026-11-30T06:00:00.000Z')
  })
})
