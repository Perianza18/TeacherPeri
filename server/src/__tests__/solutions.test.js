import { describe, it, expect } from 'vitest'
import request from 'supertest'
import sharp from 'sharp'
import { Types } from 'mongoose'
import app from '../app.js'
import ContentRevision from '../models/ContentRevision.js'
import Flag from '../models/Flag.js'
import Notification from '../models/Notification.js'
import SolutionProposal from '../models/SolutionProposal.js'
import User from '../models/User.js'
import UserBadge from '../models/UserBadge.js'
import { unreferenced } from '../lib/images.js'
import { runReviewCommand } from '../scripts/review-submissions.js'
import { account, as, content } from './profile-helpers.js'

const BODY = 'Por casillas: hay 3 colores y 4 calcetines, así que dos coinciden. $3+1=4$.'
const propose = (token, body) => request(app).post('/api/solutions').set(as(token)).send(body)

async function setup() {
  const { problem, other, draft } = await content()
  return { problem, other, draft, ana: await account('ana'), beto: await account('beto'), editor: await account('edith', 'editor') }
}

describe('Proponer una solución', () => {
  it('cualquier persona con sesión propone; se valida el texto y el problema', async () => {
    const { problem, draft, ana } = await setup()
    const id = String(problem._id)
    expect((await request(app).post('/api/solutions').send({ problemId: id, body: BODY })).status).toBe(401)
    expect((await propose(ana.token, { problemId: id, body: 'corta' })).status).toBe(400)
    expect((await propose(ana.token, { problemId: id, body: 'Una fórmula sin cerrar: $x+1 y ya.' })).status).toBe(400)
    expect((await propose(ana.token, { problemId: String(draft._id), body: BODY })).status).toBe(404)
    expect((await propose(ana.token, { problemId: id, body: BODY })).status).toBe(201)
    expect((await propose(ana.token, { problemId: id, body: BODY })).status).toBe(409)
    const mine = await request(app).get('/api/solutions/mine').set(as(ana.token))
    expect(mine.body).toHaveLength(1)
    expect(mine.body[0]).toMatchObject({ status: 'pending', body: BODY, problem: { label: 'Casillas' } })
  })

  it('solo editores y admins la revisan; aceptada se publica con crédito, avisa y da puntos e insignia', async () => {
    const { problem, ana, beto, editor } = await setup()
    const id = String(problem._id)
    const created = await propose(ana.token, { problemId: id, body: BODY })
    await propose(beto.token, { problemId: id, body: `${BODY} Otra forma.` })

    expect((await request(app).get('/api/solutions/pending').set(as(ana.token))).status).toBe(403)
    expect((await request(app).post(`/api/solutions/${created.body.id}/approve`).set(as(ana.token))).status).toBe(403)
    const pending = await request(app).get('/api/solutions/pending').set(as(editor.token))
    expect(pending.body.items.map((item) => item.author)).toEqual(['ana', 'beto'])
    expect(pending.body.items[0].problem).toMatchObject({ codigo: 'P-1', titulo: 'Casillas' })

    // Nothing public until it is approved.
    expect((await request(app).get(`/api/solutions/problem/${id}`)).body.items).toEqual([])
    expect((await request(app).post(`/api/solutions/${created.body.id}/approve`).set(as(editor.token))).status).toBe(200)
    const published = await request(app).get(`/api/solutions/problem/${id}`)
    expect(published.body.items).toHaveLength(1)
    expect(published.body.items[0]).toMatchObject({ body: BODY, author: { username: 'ana', frame: 'lapiz' } })

    expect(await Notification.findOne({ user: ana.user._id, type: 'solution-approved' })).toBeTruthy()
    expect(await ContentRevision.findOne({ kind: 'review', action: 'approved' })).toBeTruthy()
    expect(await UserBadge.exists({ user: ana.user._id, badge: 'solutions-1' })).toBeTruthy()
    expect((await User.findById(ana.user._id).lean()).points).toBe(25)
    const profile = await request(app).get('/api/profiles/ana')
    expect(profile.body.level).toMatchObject({ points: 25, frame: 'lapiz', next: { id: 'bronce', remaining: 75 } })
    expect(profile.body.stats.solutions).toBe(1)
  })

  it('rechazar pide motivo y avisa; quien la envió puede retirarla mientras está en revisión', async () => {
    const { problem, ana, beto, editor } = await setup()
    const id = String(problem._id)
    const a = await propose(ana.token, { problemId: id, body: BODY })
    const b = await propose(beto.token, { problemId: id, body: BODY })
    expect((await request(app).post(`/api/solutions/${a.body.id}/reject`).set(as(editor.token)).send({ reason: 'no' })).status).toBe(400)
    expect((await request(app).post(`/api/solutions/${a.body.id}/reject`).set(as(editor.token)).send({ reason: 'Falta justificar el caso de 2 colores.' })).status).toBe(200)
    const notice = await Notification.findOne({ user: ana.user._id, type: 'solution-rejected' }).lean()
    expect(notice.message).toContain('Falta justificar')
    expect((await User.findById(ana.user._id).lean()).points ?? 0).toBe(0)
    // After a rejection the same person can try again.
    expect((await propose(ana.token, { problemId: id, body: BODY })).status).toBe(201)

    expect((await request(app).delete(`/api/solutions/${b.body.id}`).set(as(ana.token))).status).toBe(404)
    expect((await request(app).delete(`/api/solutions/${b.body.id}`).set(as(beto.token))).status).toBe(200)
    expect((await SolutionProposal.findById(b.body.id).lean()).status).toBe('withdrawn')
  })

  it('publica la edición con crédito, conserva el texto exacto y entrega mensajes en ambas decisiones', async () => {
    const { problem, ana, beto, editor } = await setup()
    const admin = await account('admin', 'admin')
    const problemId = String(problem._id)
    const original = `  ${BODY}\n\n`
    const edited = BODY.replace('$3+1=4$', '$4>3$')
    const { body: { id } } = await propose(ana.token, { problemId, body: original })
    const approve = (token, body) => request(app).post(`/api/solutions/${id}/approve`).set(as(token)).send(body)
    const reject = (id, token, body) => request(app).post(`/api/solutions/${id}/reject`).set(as(token)).send(body)
    const message = 'Gracias por tu explicación.'
    const reason = 'Falta justificar el último paso.'

    expect((await approve(ana.token, { body: edited, message })).status).toBe(403)
    expect((await reject(id, ana.token, { reason, message })).status).toBe(403)
    expect((await approve(editor.token, { body: `${edited} $x`, message })).status).toBe(400)
    expect((await approve(editor.token, { body: edited, message: 'a'.repeat(501) })).status).toBe(400)
    const pending = await request(app).get('/api/solutions/pending').set(as(editor.token))
    expect(pending.body.items[0].body).toBe(original)

    expect((await approve(editor.token, { body: edited, message: ` ${message} ` })).status).toBe(200)
    expect((await approve(admin.token, { body: original, message })).status).toBe(404)
    expect(await SolutionProposal.findById(id).lean()).toMatchObject({ body: original, reviewedBody: edited, authorMessage: message })
    const published = await request(app).get(`/api/solutions/problem/${problemId}`)
    expect(published.body.items[0]).toMatchObject({ body: edited, author: { username: 'ana', avatar: 'a04' } })
    expect(published.body.items[0]).not.toHaveProperty('authorMessage')
    const notices = await Notification.find({ user: ana.user._id, type: 'solution-approved' }).lean()
    expect(notices).toHaveLength(1)
    expect(notices[0].message).toContain(`\n${message}`)

    const sent = await propose(beto.token, { problemId, body: BODY })
    expect((await reject(sent.body.id, admin.token, { reason, message })).status).toBe(200)
    const notice = await Notification.findOne({ user: beto.user._id, type: 'solution-rejected' }).lean()
    expect(notice.message).toContain(`${reason}\n${message}`)
  })
})

describe('Imágenes en soluciones', () => {
  const png = () => sharp({ create: { width: 16, height: 16, channels: 3, background: '#ddd' } }).png().toBuffer()
  const upload = (token, buffer, type = 'image/png') => request(app).post('/api/images').set(as(token)).set('Content-Type', type).send(buffer)
  const attachment = async (token, alt) => ({ image: (await upload(token, await png())).body._id, alt })

  it('aplica tipo, tamaño, cantidad, descripción y propiedad usando las imágenes compartidas', async () => {
    const { problem, ana, beto } = await setup()
    const submit = (images) => propose(ana.token, { problemId: String(problem._id), body: BODY, images })
    const buffer = await png()
    expect((await upload(ana.token, Buffer.concat([buffer, Buffer.alloc(5 * 1024 * 1024)]))).status).toBe(413)
    expect((await upload(ana.token, Buffer.from('<svg></svg>'), 'image/svg+xml')).status).toBe(415)
    const first = await attachment(ana.token, 'Figura uno')
    const foreign = await attachment(beto.token, 'Figura de otra cuenta')
    expect((await submit([{ ...first, alt: ' ' }])).status).toBe(400)
    expect((await submit([foreign])).status).toBe(403)
    expect((await submit([first, first])).status).toBe(400)
    const valid = [first]
    for (const n of [2, 3, 4, 5]) valid.push(await attachment(ana.token, `Figura ${n}`))
    expect((await submit(valid)).body.error).toMatch(/máximo 4 imágenes/)
    expect((await submit(valid.slice(0, 4))).status).toBe(201)
  })

  it('conserva adjuntos en Revisión, publicación, edición del autor y Edición del equipo', async () => {
    const { problem, ana, editor } = await setup()
    const problemId = String(problem._id)
    const a = await attachment(ana.token, 'Figura original')
    const b = await attachment(ana.token, 'Figura descartada')
    const c = await attachment(ana.token, 'Figura añadida')
    const { body: { id } } = await propose(ana.token, { problemId, body: BODY, images: [a, b] })
    const decide = (body) => request(app).post(`/api/solutions/${id}/approve`).set(as(editor.token)).send(body)
    const pending = async () => (await request(app).get('/api/solutions/pending').set(as(editor.token))).body.items[0]
    const published = async () => (await request(app).get(`/api/solutions/problem/${problemId}`)).body.items[0]

    expect((await pending()).images).toMatchObject([a, b])
    const cli = await runReviewCommand({ command: 'solutions' })
    expect(cli[0].images[0]).toMatchObject({ ...a, url: `/api/images/${a.image}` })
    expect(await unreferenced([a.image, b.image].map((id) => new Types.ObjectId(id)))).toEqual([])
    expect((await decide({ removeImages: [c.image] })).status).toBe(400)
    expect((await decide({ removeImages: [b.image] })).status).toBe(200)
    expect((await published()).images).toMatchObject([a])
    expect((await request(app).get(`/api/images/${a.image}`)).headers['content-type']).toBe('image/webp')

    const edit = (token, images) => request(app).post(`/api/solutions/${id}/edit`).set(as(token)).send({ body: BODY, images })
    expect((await edit(editor.token, [a, c])).status).toBe(403)
    expect((await edit(ana.token, [a, c])).status).toBe(200)
    expect((await published()).images).toMatchObject([a])
    const draft = await pending()
    expect(draft.images).toMatchObject([a, c])
    expect((await decide({ version: draft.version })).status).toBe(200)
    expect((await published()).images).toMatchObject([a, c])

    const direct = (token, images) => request(app).put(`/api/solutions/${id}`).set(as(token)).send({ body: BODY, images })
    expect((await direct(ana.token, [a])).status).toBe(403)
    const queue = await request(app).get(`/api/edicion/solutions?problem=${problemId}`).set(as(editor.token))
    expect(queue.body.items[0].images).toMatchObject([a, c])
    expect((await direct(editor.token, [])).status).toBe(200)
    expect((await published()).images).toEqual([])
  })
})

describe('Puntos y marcos', () => {
  it('resolver y comentar no dan puntos; una sugerencia aplicada sí', async () => {
    const { problem, ana, editor } = await setup()
    const id = String(problem._id)
    await request(app).put(`/api/problems/${id}/solved`).set(as(ana.token))
    await request(app).post(`/api/problems/${id}/comments`).set(as(ana.token)).send({ body: 'Me salió con casillas.' })
    expect((await request(app).get('/api/profiles/ana')).body.level.points).toBe(0)

    const flag = await request(app).post('/api/flags').set(as(ana.token)).send({ targetType: 'problem', targetId: id, message: 'En el enunciado falta decir cuántos colores hay.' })
    await request(app).post(`/api/flags/${flag.body._id}/status`).set(as(editor.token)).send({ status: 'resolved' })
    expect((await Flag.findById(flag.body._id).lean()).status).toBe('resolved')
    expect((await User.findById(ana.user._id).lean()).points).toBe(10)
  })

  it('solo se puede elegir un marco desbloqueado; sin elegir se muestra el mejor', async () => {
    const { ana } = await setup()
    expect((await request(app).put('/api/profiles/me').set(as(ana.token)).send({ frame: 'oro' })).status).toBe(403)
    expect((await request(app).put('/api/profiles/me').set(as(ana.token)).send({ frame: 'arcoiris' })).status).toBe(400)
    await User.updateOne({ _id: ana.user._id }, { points: 600 })
    const me = await request(app).get('/api/auth/me').set(as(ana.token))
    expect(me.body.user.frame).toBe('plata')
    const saved = await request(app).put('/api/profiles/me').set(as(ana.token)).send({ frame: 'bronce' })
    expect(saved.status).toBe(200)
    expect(saved.body.frame).toBe('bronce')
    expect((await request(app).put('/api/profiles/me').set(as(ana.token)).send({ frame: null })).body.frame).toBe('plata')
  })
})

describe('Avatares que se compran con puntos', () => {
  const buy = (token, id) => request(app).post(`/api/profiles/me/avatars/${id}`).set(as(token))

  it('las cuentas nuevas y las figuras que ya no se ofrecen muestran «π»', async () => {
    const { ana } = await setup()
    expect((await request(app).get('/api/profiles/ana')).body.avatar).toBe('a04')
    await User.updateOne({ _id: ana.user._id }, { avatar: 'a07' })
    expect((await request(app).get('/api/profiles/ana')).body.avatar).toBe('a04')
    expect((await request(app).put('/api/profiles/me').set(as(ana.token)).send({ avatar: 'a07' })).status).toBe(400)
    expect((await request(app).put('/api/profiles/me').set(as(ana.token)).send({ avatar: 'gato-dormido' })).status).toBe(403)
    expect((await request(app).put('/api/profiles/me').set(as(ana.token)).send({ avatar: 'a04' })).status).toBe(200)
  })

  it('quien ya tenía un dibujo original se lo queda gratis, aunque cambie; los demás siguen bloqueados', async () => {
    const { ana } = await setup()
    await User.updateOne({ _id: ana.user._id }, { avatar: 'gatito-batalla' })
    const put = (avatar) => request(app).put('/api/profiles/me').set(as(ana.token)).send({ avatar })
    expect((await request(app).get('/api/profiles/ana')).body.avatar).toBe('gatito-batalla')
    expect((await request(app).get('/api/profiles/ana').set(as(ana.token))).body.unlockedAvatars).toEqual(['gatito-batalla'])
    expect((await put('gato-dormido')).status).toBe(403)
    expect((await put('a04')).status).toBe(200)
    expect((await put('gatito-batalla')).status).toBe(200)
    const stored = await User.findById(ana.user._id).lean()
    expect(stored).toMatchObject({ avatar: 'gatito-batalla', freeAvatars: ['gatito-batalla'], unlockedAvatars: [] })
    // Keeping it costs nothing: the balance is not touched.
    expect((await request(app).get('/api/profiles/ana').set(as(ana.token))).body.level.balance).toBe(0)
    // A special drawing saved without buying it does not count.
    await User.updateOne({ _id: ana.user._id }, { avatar: 'gatito-leon' })
    expect((await request(app).get('/api/profiles/ana')).body.avatar).toBe('a04')
  })

  it('el equipo usa todos los dibujos sin comprarlos', async () => {
    const { ana, editor } = await setup()
    await User.updateMany({}, { avatar: 'gatito-leon' })
    expect((await request(app).get('/api/profiles/ana')).body.avatar).toBe('a04')
    expect((await request(app).get('/api/profiles/edith')).body.avatar).toBe('gatito-leon')
    const own = await request(app).get('/api/profiles/edith').set(as(editor.token))
    expect(own.body.unlockedAvatars).toHaveLength(17)
    expect((await request(app).post('/api/profiles/me/avatars/gatito-leon').set(as(editor.token))).status).toBe(200)
    expect((await User.findById(editor.user._id).lean()).unlockedAvatars).toEqual([])
    expect(ana).toBeTruthy()
  })

  it('se compra con el saldo; gastar no baja el marco y no se puede usar sin comprar', async () => {
    const { problem, other, ana, editor } = await setup()
    expect((await request(app).put('/api/profiles/me').set(as(ana.token)).send({ avatar: 'gato-de-traje' })).status).toBe(403)
    expect((await buy(ana.token, 'gato-de-traje')).status).toBe(403)
    expect((await buy(ana.token, 'no-existe')).status).toBe(404)

    // Two accepted solutions, to two problems: 50 points.
    for (const target of [problem, other]) {
      const sent = await propose(ana.token, { problemId: String(target._id), body: BODY })
      await request(app).post(`/api/solutions/${sent.body.id}/approve`).set(as(editor.token))
    }
    const bought = await buy(ana.token, 'gato-pensando')
    expect(bought.status).toBe(200)
    expect(bought.body).toEqual({ unlockedAvatars: ['gato-pensando'], balance: 10 })
    expect((await buy(ana.token, 'gato-de-traje')).status).toBe(403)
    expect((await buy(ana.token, 'gato-pensando')).body.balance).toBe(10)

    expect((await request(app).put('/api/profiles/me').set(as(ana.token)).send({ avatar: 'gato-pensando' })).status).toBe(200)
    const profile = await request(app).get('/api/profiles/ana').set(as(ana.token))
    expect(profile.body).toMatchObject({ avatar: 'gato-pensando', unlockedAvatars: ['gato-pensando'], level: { points: 50, balance: 10, frame: 'lapiz' } })
    // Visitors do not see what someone bought.
    expect((await request(app).get('/api/profiles/ana')).body.unlockedAvatars).toBeUndefined()
  })
})
