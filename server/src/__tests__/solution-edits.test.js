import { describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../app.js'
import ContentRevision from '../models/ContentRevision.js'
import Notification from '../models/Notification.js'
import SolutionProposal from '../models/SolutionProposal.js'
import User from '../models/User.js'
import { account, as, content } from './profile-helpers.js'

const BODY = 'Por casillas: hay 3 colores y 4 calcetines, así que dos coinciden. $3+1=4$.'
const EDIT = 'Por casillas: hay 3 colores y 4 calcetines; por lo tanto dos coinciden. $3+1=4$.'
const EDIT2 = 'Por el principio de casillas: 3 colores y 4 calcetines, así que dos coinciden. $4>3$.'

// A published solution by ana, plus a regular user (beto), an editor and an admin.
async function setup() {
  const { problem } = await content()
  const [ana, beto, editor, admin] = [await account('ana'), await account('beto'), await account('edith', 'editor'), await account('alma', 'admin')]
  const sent = await request(app).post('/api/solutions').set(as(ana.token)).send({ problemId: String(problem._id), body: BODY })
  await request(app).post(`/api/solutions/${sent.body.id}/approve`).set(as(admin.token))
  return { problemId: String(problem._id), id: sent.body.id, ana, beto, editor, admin }
}

const published = async (problemId, token) => {
  const req = request(app).get(`/api/solutions/problem/${problemId}`)
  return (await (token ? req.set(as(token)) : req)).body.items[0]
}
const editInPlace = (id, token, body) => request(app).put(`/api/solutions/${id}`).set(as(token)).send({ body })
const proposeEdit = (id, token, body) => request(app).post(`/api/solutions/${id}/edit`).set(as(token)).send({ body })
const pending = async (token) => (await request(app).get('/api/solutions/pending').set(as(token))).body.items

describe('Editores editan soluciones publicadas', () => {
  it('se publica al momento, conserva el crédito, avisa a la autora y a los admins', async () => {
    const { problemId, id, ana, beto, editor, admin } = await setup()
    expect((await request(app).put(`/api/solutions/${id}`).send({ body: EDIT })).status).toBe(401)
    expect((await editInPlace(id, beto.token, EDIT)).status).toBe(403)
    expect((await editInPlace(id, ana.token, EDIT)).status).toBe(403)
    expect((await editInPlace(id, editor.token, 'corta')).status).toBe(400)
    expect((await editInPlace(id, editor.token, `${EDIT} $x`)).status).toBe(400)
    expect((await editInPlace(id, editor.token, BODY)).status).toBe(400)

    const saved = await editInPlace(id, editor.token, EDIT)
    expect(saved.status).toBe(200)
    const item = await published(problemId)
    expect(item).toMatchObject({ id, body: EDIT, author: { username: 'ana' }, edited: { at: expect.any(String) } })
    expect(item.edited).not.toHaveProperty('by')
    expect(item).not.toHaveProperty('pendingEdit')
    expect(await SolutionProposal.findById(id).lean()).toMatchObject({ body: BODY, reviewedBody: EDIT, status: 'approved' })

    const notice = await Notification.findOne({ user: ana.user._id, type: 'solution-edited' }).lean()
    expect(notice.message).toContain('@edith')
    const revision = await ContentRevision.findOne({ kind: 'edit', target: problemId }).lean()
    expect(revision.changes[0]).toMatchObject({ field: 'communitySolution', before: BODY, after: EDIT })
    expect(await Notification.exists({ user: admin.user._id, type: 'content-edited' })).toBeTruthy()
    // Points are not touched.
    expect((await User.findById(ana.user._id).lean()).points).toBe(25)
  })

  it('una solución que no está publicada no se puede editar así', async () => {
    const { problemId, beto, editor } = await setup()
    const sent = await request(app).post('/api/solutions').set(as(beto.token)).send({ problemId, body: BODY })
    expect((await editInPlace(sent.body.id, editor.token, EDIT)).status).toBe(404)
    expect((await editInPlace('nope', editor.token, EDIT)).status).toBe(404)
  })
})

describe('La autora edita su propia solución', () => {
  it('va a Revisión como edición; lo publicado no cambia hasta aprobarla, y conserva id y crédito', async () => {
    const { problemId, id, ana, beto, editor } = await setup()
    expect((await proposeEdit(id, beto.token, EDIT)).status).toBe(403)
    expect((await proposeEdit(id, editor.token, EDIT)).status).toBe(403)
    expect((await proposeEdit(id, ana.token, BODY)).status).toBe(400)
    expect((await proposeEdit(id, ana.token, `${EDIT} $x`)).status).toBe(400)

    expect((await proposeEdit(id, ana.token, EDIT)).status).toBe(200)
    expect((await published(problemId)).body).toBe(BODY)
    expect(await published(problemId)).not.toHaveProperty('pendingEdit')
    expect((await published(problemId, beto.token))).not.toHaveProperty('pendingEdit')
    expect((await published(problemId, ana.token)).pendingEdit).toMatchObject({ body: EDIT })
    const mine = (await request(app).get('/api/solutions/mine').set(as(ana.token))).body
    expect(mine[0]).toMatchObject({ status: 'approved', publishedBody: BODY, pendingEdit: { body: EDIT } })

    // Editing again replaces the waiting edit: one per solution.
    expect((await proposeEdit(id, ana.token, EDIT2)).status).toBe(200)
    const queue = await pending(editor.token)
    expect(queue).toHaveLength(1)
    expect(queue[0]).toMatchObject({ id, kind: 'edit', author: 'ana', body: EDIT2, current: BODY, base: BODY, conflict: false })

    // A stale version (the author replaced the edit) is refused.
    const approve = (body) => request(app).post(`/api/solutions/${id}/approve`).set(as(editor.token)).send(body)
    expect((await approve({ version: new Date(0).toISOString() })).status).toBe(409)
    expect((await approve({ version: queue[0].version })).status).toBe(200)

    const item = await published(problemId, ana.token)
    expect(item).toMatchObject({ id, body: EDIT2, author: { username: 'ana' }, edited: { at: expect.any(String) }, pendingEdit: null })
    expect(await SolutionProposal.countDocuments()).toBe(1)
    expect(await pending(editor.token)).toEqual([])
    expect(await Notification.exists({ user: ana.user._id, type: 'solution-approved', message: /cambios/ })).toBeTruthy()
    expect((await User.findById(ana.user._id).lean()).points).toBe(25)
  })

  it('rechazada deja lo publicado como estaba y la autora ve el motivo', async () => {
    const { problemId, id, ana, editor } = await setup()
    await proposeEdit(id, ana.token, EDIT)
    const reject = (reason) => request(app).post(`/api/solutions/${id}/reject`).set(as(editor.token)).send({ reason })
    expect((await reject('no')).status).toBe(400)
    expect((await reject('El cambio quita la justificación del último paso.')).status).toBe(200)
    expect((await published(problemId)).body).toBe(BODY)
    const stored = await SolutionProposal.findById(id).lean()
    expect(stored.status).toBe('approved')
    expect(stored.pendingEdit).toBeUndefined()
    const mine = (await request(app).get('/api/solutions/mine').set(as(ana.token))).body
    expect(mine[0]).toMatchObject({ pendingEdit: null, editRejection: { reason: 'El cambio quita la justificación del último paso.' } })
    expect(await Notification.exists({ user: ana.user._id, type: 'solution-rejected' })).toBeTruthy()
    // A new edit clears the old reason.
    await proposeEdit(id, ana.token, EDIT2)
    expect((await request(app).get('/api/solutions/mine').set(as(ana.token))).body[0].editRejection).toBeNull()
  })

  it('si un editor cambia lo publicado mientras espera, la edición se queda y se marca el conflicto', async () => {
    const { problemId, id, ana, editor } = await setup()
    await proposeEdit(id, ana.token, EDIT)
    expect((await editInPlace(id, editor.token, EDIT2)).status).toBe(200)
    expect((await published(problemId)).body).toBe(EDIT2)
    const [item] = await pending(editor.token)
    expect(item).toMatchObject({ kind: 'edit', body: EDIT, base: BODY, current: EDIT2, conflict: true })
  })

  it('las soluciones de antes (sin campos nuevos) siguen funcionando', async () => {
    const { problemId, id, ana } = await setup()
    await SolutionProposal.collection.updateOne({ _id: (await SolutionProposal.findById(id))._id }, { $unset: { reviewedBody: 1 } })
    expect(await published(problemId)).toMatchObject({ body: BODY, edited: null })
    expect((await proposeEdit(id, ana.token, EDIT)).status).toBe(200)
  })
})

describe('Eliminar una solución publicada', () => {
  const remove = (id, token, body = {}) => request(app).delete(`/api/solutions/${id}`).set(as(token)).send(body)

  it('un editor la elimina con motivo: sale de la página, avisa a la autora y a los admins, y le quita los puntos', async () => {
    const { problemId, id, ana, beto, editor, admin } = await setup()
    expect((await request(app).delete(`/api/solutions/${id}`)).status).toBe(401)
    expect((await remove(id, beto.token, { reason: 'No me gusta esta solución.' })).status).toBe(403)
    expect((await remove(id, editor.token)).status).toBe(400)
    expect((await remove(id, editor.token, { reason: 'no' })).status).toBe(400)
    expect((await remove(id, editor.token, { reason: 'La solución usa un paso falso.' })).status).toBe(200)

    expect(await published(problemId)).toBeUndefined()
    expect(await SolutionProposal.findById(id).lean()).toMatchObject({ status: 'deleted', deleteReason: 'La solución usa un paso falso.' })
    const notice = await Notification.findOne({ user: ana.user._id, type: 'solution-deleted' }).lean()
    expect(notice.message).toContain('La solución usa un paso falso.')
    expect(await ContentRevision.exists({ kind: 'review', action: 'deleted' })).toBeTruthy()
    expect(await Notification.exists({ user: admin.user._id, type: 'editor-reviewed' })).toBeTruthy()
    expect((await User.findById(ana.user._id).lean()).points ?? 0).toBe(0)
    const mine = (await request(app).get('/api/solutions/mine').set(as(ana.token))).body
    expect(mine[0]).toMatchObject({ status: 'deleted', reason: 'La solución usa un paso falso.' })
    // Already gone.
    expect((await remove(id, editor.token, { reason: 'Otra vez el mismo motivo.' })).status).toBe(404)
  })

  it('la autora elimina la suya sin motivo; su edición pendiente se va con ella', async () => {
    const { problemId, id, ana, editor } = await setup()
    await proposeEdit(id, ana.token, EDIT)
    expect((await remove(id, ana.token)).status).toBe(200)
    expect(await published(problemId)).toBeUndefined()
    expect(await pending(editor.token)).toEqual([])
    expect(await Notification.exists({ type: 'solution-deleted' })).toBeFalsy()
    expect((await request(app).get('/api/solutions/mine').set(as(ana.token))).body).toEqual([])
    expect((await User.findById(ana.user._id).lean()).points ?? 0).toBe(0)
  })
})
