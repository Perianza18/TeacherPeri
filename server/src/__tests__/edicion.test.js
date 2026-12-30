import { describe, it, expect } from 'vitest'
import request from 'supertest'
import app from '../app.js'
import Category from '../models/Category.js'
import ContentRevision from '../models/ContentRevision.js'
import Exam from '../models/Exam.js'
import Notification from '../models/Notification.js'
import Problem from '../models/Problem.js'
import ProblemSubmission from '../models/ProblemSubmission.js'
import SolutionProposal from '../models/SolutionProposal.js'
import Topic from '../models/Topic.js'
import User from '../models/User.js'
import { renameFolder } from '../lib/review/service.js'
import { createFolder, deleteFolder, mergeFolder, moveFolder } from '../lib/review/folders.js'
import { syncAllFolderExams } from '../lib/examSync.js'
import { movedCredit } from '../lib/folderMoves.js'

const as = (token) => ({ Authorization: `Bearer ${token}` })
const legacy = { tema: 'Álgebra', tipo: 'Examen', dificultad: 'Media' }

async function account(username, role = 'user') {
  const res = await request(app).post('/api/auth/signup').send({ username, email: `${username}@test.com`, password: 'clave12345' })
  if (role !== 'user') await User.updateOne({ username }, { role })
  return { token: res.body.token, user: await User.findOne({ username }).lean() }
}

// Exámenes › USAMO › USAMO 2020 / USAMO 2022, plus U-00003 filed straight in
// «USAMO» (like U-00089 on the live site), and Exámenes › OMM › 2024.
async function setup() {
  const algebra = await Topic.create({ name: 'Álgebra', slug: 'omm-algebra' })
  const root = await Category.create({ name: 'Exámenes', kind: 'exam' })
  const usamo = await Category.create({ name: 'USAMO', kind: 'exam', parent: root._id })
  const u2020 = await Category.create({ name: 'USAMO 2020', kind: 'exam', parent: usamo._id })
  const u2022 = await Category.create({ name: 'USAMO 2022', kind: 'exam', parent: usamo._id })
  const omm = await Category.create({ name: 'OMM', kind: 'exam', parent: root._id })
  const omm2024 = await Category.create({ name: '2024', kind: 'exam', parent: omm._id })
  const ana = await account('ana')
  const editor = await account('edith', 'editor')
  const admin = await account('elias', 'admin')
  const problem = (codigo, folder, extra = {}) => Problem.create({ codigo, titulo: 'Problema', enunciado: `Demuestra que ${codigo} es un problema de prueba con $n^2$.`, ...legacy, año: '2020', categories: [folder._id], ...extra })
  const p1 = await problem('U-00001', u2020, { author: ana.user._id, problemNumber: 1, competition: 'USAMO', sourceAttribution: 'USAMO › USAMO 2020. Propuesto por @ana.' })
  const p2 = await problem('U-00002', u2022, { author: ana.user._id, problemNumber: 1, año: '2022', competition: 'USAMO', sourceAttribution: 'USAMO › USAMO 2022. Propuesto por @ana.' })
  const p3 = await problem('U-00003', usamo, { author: ana.user._id, año: '2021', competition: 'USAMO', sourceAttribution: 'USAMO. Propuesto por @ana.' })
  const official = await problem('USAMO-2022-P2', u2022, { problemNumber: 2, año: '2022', sourceAttribution: 'United States of America Mathematical Olympiad' })
  const omm1 = await problem('OMM-2024-P1', omm2024, { problemNumber: 1, año: '2024', sourceAttribution: 'Olimpiada Mexicana de Matemáticas' })
  await syncAllFolderExams({ apply: true })
  return { algebra, root, usamo, u2020, u2022, omm, omm2024, ana, editor, admin, p1, p2, p3, official, omm1 }
}

const credit = async (problem) => (await Problem.findById(problem._id).lean()).sourceAttribution
const examOf = (folder) => Exam.findOne({ categories: folder._id }).lean()

describe('movedCredit', () => {
  it('cambia solo el crédito automático que empieza con la ruta', () => {
    expect(movedCredit('USAMO › USAMO 2020. Propuesto por @ana.', ['USAMO', 'USAMO 2020'], ['USA', 'USAMO 2020'])).toBe('USA › USAMO 2020. Propuesto por @ana.')
    expect(movedCredit('United States of America Mathematical Olympiad', ['USAMO'], ['USA'])).toBe('United States of America Mathematical Olympiad')
    expect(movedCredit('USAMO 2020 es difícil. Propuesto por @ana.', ['USAMO'], ['USA'])).toBe('USAMO 2020 es difícil. Propuesto por @ana.')
    expect(movedCredit(undefined, ['USAMO'], ['USA'])).toBeUndefined()
  })
})

describe('Edición › Carpetas: renombrar', () => {
  it('el modo de prueba no escribe; al aplicar cambia los créditos de la carpeta y de sus subcarpetas', async () => {
    const ctx = await setup()
    const plan = await renameFolder({ ref: String(ctx.usamo._id), name: 'USA MO', reviewer: ctx.editor.user })
    expect(plan.mode).toBe('dry-run')
    expect(plan.changes[0]).toBe('Renombrar «Exámenes › USAMO» a «USA MO».')
    expect(plan.changes).toContain('Crédito de U-00001: «USAMO › USAMO 2020. Propuesto por @ana.» → «USA MO › USAMO 2020. Propuesto por @ana.»')
    expect((await Category.findById(ctx.usamo._id).lean()).name).toBe('USAMO')
    expect(await credit(ctx.p1)).toBe('USAMO › USAMO 2020. Propuesto por @ana.')

    await renameFolder({ ref: String(ctx.usamo._id), name: 'USA MO', reviewer: ctx.editor.user, apply: true })
    expect(await credit(ctx.p1)).toBe('USA MO › USAMO 2020. Propuesto por @ana.')
    expect(await credit(ctx.p2)).toBe('USA MO › USAMO 2022. Propuesto por @ana.')
    expect(await credit(ctx.p3)).toBe('USA MO. Propuesto por @ana.')
    expect(await credit(ctx.official)).toBe('United States of America Mathematical Olympiad')
    expect((await Problem.findById(ctx.p1._id).lean()).competition).toBe('USA MO')
    expect(await examOf(ctx.u2020)).toMatchObject({ competition: 'USA MO', year: '2020' })
  })

  it('una carpeta aprobada también se puede renombrar, pero no con el nombre de una hermana ni con el mismo', async () => {
    const ctx = await setup()
    await expect(renameFolder({ ref: String(ctx.u2020._id), name: 'usamo 2022', reviewer: ctx.editor.user })).rejects.toThrow('Ya existe una carpeta con ese nombre')
    await expect(renameFolder({ ref: String(ctx.u2020._id), name: 'USAMO 2020', reviewer: ctx.editor.user })).rejects.toThrow('nombre distinto')
  })
})

describe('Edición › Carpetas: mover', () => {
  it('no deja mover una carpeta dentro de sí misma ni de una de sus subcarpetas', async () => {
    const ctx = await setup()
    await expect(moveFolder({ ref: String(ctx.usamo._id), parent: String(ctx.usamo._id), reviewer: ctx.editor.user, apply: true })).rejects.toThrow('dentro de sí misma')
    await expect(moveFolder({ ref: String(ctx.usamo._id), parent: String(ctx.u2020._id), reviewer: ctx.editor.user, apply: true })).rejects.toThrow('dentro de sí misma')
    await expect(moveFolder({ ref: String(ctx.u2020._id), parent: String(ctx.usamo._id), reviewer: ctx.editor.user })).rejects.toThrow('ya está dentro')
    await expect(moveFolder({ ref: String(ctx.root._id), parent: String(ctx.omm._id), reviewer: ctx.editor.user })).rejects.toThrow('«Exámenes» no se puede cambiar')
    expect((await Category.findById(ctx.usamo._id).lean()).parent.toString()).toBe(String(ctx.root._id))
  })

  it('mueve la carpeta con sus problemas: créditos, competencia y examen siguen la ruta nueva', async () => {
    const ctx = await setup()
    const result = await moveFolder({ ref: String(ctx.u2020._id), parent: String(ctx.omm._id), reviewer: ctx.editor.user, apply: true })
    expect(result.changes[0]).toBe('Mover «Exámenes › USAMO › USAMO 2020» a «Exámenes › OMM»: queda «Exámenes › OMM › USAMO 2020».')
    expect(String((await Category.findById(ctx.u2020._id).lean()).parent)).toBe(String(ctx.omm._id))
    expect(await credit(ctx.p1)).toBe('OMM › USAMO 2020. Propuesto por @ana.')
    expect((await Problem.findById(ctx.p1._id).lean()).competition).toBe('OMM')
    expect(await examOf(ctx.u2020)).toMatchObject({ competition: 'OMM', year: '2020', round: 'USAMO', publicationStatus: 'published' })
    const revision = await ContentRevision.findOne({ action: 'moved' }).lean()
    expect(revision).toMatchObject({ kind: 'review', targetType: 'folder', editorRole: 'editor' })
  })

  it('respeta la regla de nombres entre hermanas', async () => {
    const ctx = await setup()
    await Category.create({ name: 'usamo 2020', kind: 'exam', parent: ctx.omm._id })
    await expect(moveFolder({ ref: String(ctx.u2020._id), parent: String(ctx.omm._id), reviewer: ctx.editor.user })).rejects.toThrow('ya tiene una carpeta llamada')
  })
})

describe('Edición › Carpetas: fusionar', () => {
  it('pasa problemas, envíos pendientes y examen; oculta la carpeta vacía sin borrarla', async () => {
    const ctx = await setup()
    const sent = await request(app).post('/api/submissions').set(as(ctx.ana.token)).send({ enunciado: 'Prueba que el producto de dos impares consecutivos más uno es un cuadrado.', topics: [String(ctx.algebra._id)], isExam: true, examFolder: String(ctx.u2022._id), problemNumber: 3 })
    expect(sent.status).toBe(201)
    const plan = await mergeFolder({ ref: String(ctx.u2022._id), into: String(ctx.u2020._id), reviewer: ctx.editor.user })
    expect(plan.changes[0]).toBe('Fusionar «Exámenes › USAMO › USAMO 2022» con «Exámenes › USAMO › USAMO 2020».')
    expect(plan.changes).toContain('1 envío pendiente pasa a «Exámenes › USAMO › USAMO 2020».')
    expect(plan.changes).toContain('El examen de «Exámenes › USAMO › USAMO 2022» deja de publicarse: «Exámenes › USAMO › USAMO 2020» ya tiene el suyo.')

    await mergeFolder({ ref: String(ctx.u2022._id), into: String(ctx.u2020._id), reviewer: ctx.editor.user, apply: true })
    for (const p of [ctx.p2, ctx.official]) expect((await Problem.findById(p._id).lean()).categories.map(String)).toEqual([String(ctx.u2020._id)])
    expect(await credit(ctx.p2)).toBe('USAMO › USAMO 2020. Propuesto por @ana.')
    expect(await credit(ctx.official)).toBe('United States of America Mathematical Olympiad')
    expect(String((await ProblemSubmission.findOne({ status: 'pending' }).lean()).proposed.examFolder)).toBe(String(ctx.u2020._id))
    expect(await Category.findById(ctx.u2022._id).lean()).toMatchObject({ reviewStatus: 'rejected', reviewReason: 'Se unió con la carpeta «USAMO › USAMO 2020».' })
    expect((await examOf(ctx.u2022)).publicationStatus).toBe('draft')
    expect((await examOf(ctx.u2020)).problems).toHaveLength(3)
  })

  it('una carpeta con subcarpetas y un problema propio pasa todo a la otra; el examen se vuelve a ligar', async () => {
    const ctx = await setup()
    const target = await Category.create({ name: 'USA', kind: 'exam', parent: ctx.root._id })
    await mergeFolder({ ref: String(ctx.usamo._id), into: String(target._id), reviewer: ctx.admin.user, apply: true })
    expect(String((await Category.findById(ctx.u2020._id).lean()).parent)).toBe(String(target._id))
    expect(String((await Category.findById(ctx.u2022._id).lean()).parent)).toBe(String(target._id))
    expect((await Problem.findById(ctx.p3._id).lean()).categories.map(String)).toEqual([String(target._id)])
    expect(await credit(ctx.p3)).toBe('USA. Propuesto por @ana.')
    expect(await credit(ctx.p1)).toBe('USA › USAMO 2020. Propuesto por @ana.')
    expect(await examOf(ctx.u2020)).toMatchObject({ competition: 'USA', year: '2020', round: 'USAMO' })
    const relinked = await examOf(target)
    expect(relinked).toMatchObject({ publicationStatus: 'published' })
    expect(relinked.problems.map((entry) => String(entry.problem))).toEqual([String(ctx.p3._id)])
    expect((await Category.findById(ctx.usamo._id).lean()).reviewStatus).toBe('rejected')
  })

  it('no fusiona con una carpeta que está dentro, ni cuando las subcarpetas chocan de nombre', async () => {
    const ctx = await setup()
    await expect(mergeFolder({ ref: String(ctx.usamo._id), into: String(ctx.u2020._id), reviewer: ctx.editor.user })).rejects.toThrow('está dentro de ella')
    const other = await Category.create({ name: 'Otra', kind: 'exam', parent: ctx.root._id })
    await Category.create({ name: 'USAMO 2020', kind: 'exam', parent: other._id })
    await expect(mergeFolder({ ref: String(ctx.usamo._id), into: String(other._id), reviewer: ctx.editor.user, apply: true })).rejects.toThrow('ya tiene una carpeta llamada «USAMO 2020»')
    expect((await Category.findById(ctx.usamo._id).lean()).reviewStatus).toBe('approved')
  })
})

describe('Edición › Carpetas: eliminar', () => {
  it('una carpeta con contenido pide destino; con destino es una fusión registrada como eliminación', async () => {
    const ctx = await setup()
    await expect(deleteFolder({ ref: String(ctx.u2022._id), reviewer: ctx.editor.user, apply: true })).rejects.toThrow('La carpeta tiene 2 problemas. Elige a qué carpeta pasan')
    expect((await Category.findById(ctx.u2022._id).lean()).reviewStatus).toBe('approved')

    const result = await deleteFolder({ ref: String(ctx.u2022._id), into: String(ctx.u2020._id), reviewer: ctx.editor.user, apply: true })
    expect(result.changes[0]).toBe('Eliminar «Exámenes › USAMO › USAMO 2022»: todo su contenido pasa a «Exámenes › USAMO › USAMO 2020».')
    expect(await Problem.countDocuments({ categories: ctx.u2022._id })).toBe(0)
    expect(await Problem.countDocuments({ categories: ctx.u2020._id })).toBe(3)
    expect((await Category.findById(ctx.u2022._id).lean()).reviewStatus).toBe('rejected')
    expect(await ContentRevision.findOne({ action: 'deleted' }).lean()).toMatchObject({ targetType: 'folder' })
  })

  it('una carpeta vacía se oculta (nunca se borra) y su examen deja de publicarse', async () => {
    const ctx = await setup()
    const empty = await Category.create({ name: 'Vacía', kind: 'exam', parent: ctx.omm._id })
    await deleteFolder({ ref: String(empty._id), reviewer: ctx.editor.user, apply: true })
    expect(await Category.findById(empty._id).lean()).toMatchObject({ reviewStatus: 'rejected' })

    await Problem.updateOne({ _id: ctx.omm1._id }, { $set: { categories: [ctx.omm._id] } })
    await deleteFolder({ ref: String(ctx.omm2024._id), reviewer: ctx.editor.user, apply: true })
    expect((await examOf(ctx.omm2024)).publicationStatus).toBe('draft')
  })
})

describe('Edición › Carpetas: crear', () => {
  it('crea una subcarpeta aprobada y respeta los nombres de las hermanas', async () => {
    const ctx = await setup()
    const result = await createFolder({ parent: String(ctx.usamo._id), name: 'USAMO 2021', reviewer: ctx.editor.user, apply: true })
    expect(await Category.findById(result.folder._id).lean()).toMatchObject({ name: 'USAMO 2021', reviewStatus: 'approved' })
    await expect(createFolder({ parent: String(ctx.usamo._id), name: 'usamo 2021', reviewer: ctx.editor.user })).rejects.toThrow('Ya existe una carpeta llamada')
  })
})

describe('Editar problema: mover un problema de la comunidad a otra carpeta', () => {
  it('el crédito y el año siguen a la carpeta nueva (como U-00089 en «USAMO»)', async () => {
    const ctx = await setup()
    // Approved in «USAMO» on the year it was approved, not the exam's.
    await Problem.updateOne({ _id: ctx.p3._id }, { $set: { año: '2026' } })
    const created = await request(app).post('/api/edicion/folders').set(as(ctx.editor.token)).send({ parent: String(ctx.usamo._id), name: 'USAMO 2021', apply: true })
    const body = { titulo: 'Problema', enunciado: ctx.p3.enunciado, topics: [], tags: [], examFolder: String(created.body.folder._id), problemNumber: 1, images: [] }
    const res = await request(app).put(`/api/editor/problems/${ctx.p3._id}`).set(as(ctx.editor.token)).send(body)
    expect(res.status).toBe(200)
    expect(res.body.changed).toEqual(['examFolder', 'problemNumber', 'sourceAttribution', 'año'])
    expect(await Problem.findById(ctx.p3._id).lean()).toMatchObject({ sourceAttribution: 'USAMO › USAMO 2021. Propuesto por @ana.', año: '2021' })
    expect(await Exam.findOne({ categories: created.body.folder._id }).lean()).toMatchObject({ competition: 'USAMO', year: '2021', publicationStatus: 'published' })
    expect((await examOf(ctx.usamo)).publicationStatus).toBe('draft')
  })
})

describe('/api/edicion: permisos, registro y avisos', () => {
  it('solo editores y admins; cada acción queda en Cambios y avisa a los admins cuando la hace un editor', async () => {
    const ctx = await setup()
    const id = String(ctx.u2020._id)
    const calls = [
      ['get', '/api/edicion/folders'],
      ['post', '/api/edicion/folders', { parent: String(ctx.usamo._id), name: 'USAMO 2021' }],
      ['post', `/api/edicion/folders/${id}/rename`, { name: 'USAMO 2019' }],
      ['post', `/api/edicion/folders/${id}/move`, { parent: String(ctx.omm._id) }],
      ['post', `/api/edicion/folders/${id}/merge`, { into: String(ctx.u2022._id) }],
      ['post', `/api/edicion/folders/${id}/delete`, { into: String(ctx.u2022._id) }],
      ['get', '/api/edicion/problems?q=U-0'],
      ['get', '/api/edicion/solutions'],
    ]
    for (const [method, path, body] of calls) {
      expect((await request(app)[method](path).send(body)).status).toBe(401)
      expect((await request(app)[method](path).set(as(ctx.ana.token)).send(body)).status).toBe(403)
      expect((await request(app)[method](path).set(as(ctx.editor.token)).send(body)).status).toBe(200)
    }
    // Everything above was a dry run.
    expect(await ContentRevision.countDocuments()).toBe(0)
    expect((await Category.findById(id).lean())).toMatchObject({ name: 'USAMO 2020', reviewStatus: 'approved' })

    const created = await request(app).post('/api/edicion/folders').set(as(ctx.editor.token)).send({ parent: String(ctx.usamo._id), name: 'USAMO 2021', apply: true })
    expect(created.status).toBe(201)
    const renamed = await request(app).post(`/api/edicion/folders/${id}/rename`).set(as(ctx.editor.token)).send({ name: 'USAMO 2019', apply: true })
    expect(renamed.status).toBe(200)
    const bad = await request(app).post(`/api/edicion/folders/${String(ctx.usamo._id)}/move`).set(as(ctx.editor.token)).send({ parent: id, apply: true })
    expect(bad.status).toBe(400)
    expect(bad.body.error).toMatch('dentro de sí misma')

    const actions = (await ContentRevision.find().sort({ createdAt: 1 }).lean()).map((r) => r.action)
    expect(actions).toEqual(['created', 'renamed'])
    const notices = await Notification.find({ user: ctx.admin.user._id, type: 'editor-reviewed' }).sort({ createdAt: 1 }).lean()
    expect(notices.map((n) => n.message)).toEqual([
      '@edith creó la carpeta de examen «Exámenes › USAMO › USAMO 2021».',
      '@edith renombró la carpeta de examen «Exámenes › USAMO › USAMO 2020» a «USAMO 2019».',
    ])
    await request(app).post(`/api/edicion/folders/${String(ctx.omm2024._id)}/rename`).set(as(ctx.admin.token)).send({ name: 'OMM 2024', apply: true })
    expect(await Notification.countDocuments({ type: 'editor-reviewed' })).toBe(2)
  })

  it('el árbol trae carpetas aprobadas y pendientes, sin las ocultas', async () => {
    const ctx = await setup()
    await Category.create({ name: 'Pendiente', kind: 'exam', parent: ctx.usamo._id, reviewStatus: 'pending', createdBy: ctx.ana.user._id })
    await Category.create({ name: 'Oculta', kind: 'exam', parent: ctx.usamo._id, reviewStatus: 'rejected' })
    const res = await request(app).get('/api/edicion/folders').set(as(ctx.editor.token))
    const byName = Object.fromEntries(res.body.map((f) => [f.name, f]))
    expect(byName.Pendiente).toMatchObject({ reviewStatus: 'pending', createdBy: 'ana', problems: 0 })
    expect(byName.Oculta).toBeUndefined()
    expect(byName.USAMO).toMatchObject({ problems: 1, exam: true })
    expect(byName['USAMO 2022']).toMatchObject({ problems: 2, exam: true })
  })
})

describe('/api/edicion: búsquedas', () => {
  it('Problemas por código, enunciado, carpeta o autor', async () => {
    const ctx = await setup()
    const search = async (q) => (await request(app).get(`/api/edicion/problems?q=${encodeURIComponent(q)}`).set(as(ctx.editor.token))).body.items.map((p) => p.codigo)
    expect(await search('u-00003')).toEqual(['U-00003'])
    expect(await search('USAMO-2022-P2 es un problema')).toEqual(['USAMO-2022-P2'])
    expect(await search('usamo 2022')).toEqual(['U-00002', 'USAMO-2022-P2'])
    expect(await search('@ana')).toEqual(['U-00001', 'U-00002', 'U-00003'])
    const inFolder = await request(app).get(`/api/edicion/problems?folder=${ctx.usamo._id}`).set(as(ctx.editor.token))
    expect(inFolder.body.items.map((p) => p.codigo).sort()).toEqual(['U-00001', 'U-00002', 'U-00003', 'USAMO-2022-P2'])
    const one = inFolder.body.items.find((p) => p.codigo === 'U-00003')
    expect(one).toMatchObject({ author: 'ana', folder: { path: ['USAMO'] } })
  })

  it('Soluciones publicadas por problema o por autor', async () => {
    const ctx = await setup()
    const body = 'Como $n^2+n=n(n+1)$ es producto de consecutivos, siempre es par.'
    await SolutionProposal.create({ problem: ctx.p1._id, author: ctx.ana.user._id, body, status: 'approved', reviewedAt: new Date() })
    await SolutionProposal.create({ problem: ctx.omm1._id, author: ctx.editor.user._id, body, status: 'pending' })
    const search = async (q) => (await request(app).get(`/api/edicion/solutions?q=${encodeURIComponent(q)}`).set(as(ctx.editor.token))).body.items
    expect((await search('U-00001')).map((s) => [s.problem.codigo, s.author.username])).toEqual([['U-00001', 'ana']])
    expect((await search('ana')).map((s) => s.problem.codigo)).toEqual(['U-00001'])
    expect(await search('OMM-2024')).toEqual([])
    const ofProblem = await request(app).get(`/api/edicion/solutions?problem=${ctx.p1._id}`).set(as(ctx.editor.token))
    expect(ofProblem.body.items.map((s) => s.author.username)).toEqual(['ana'])
    expect(ofProblem.body.items[0].problem).toMatchObject({ problemNumber: 1, folder: { path: ['USAMO', 'USAMO 2020'] } })
    const inFolder = await request(app).get(`/api/edicion/problems?folder=${ctx.u2020._id}`).set(as(ctx.editor.token))
    expect(inFolder.body.items.map((p) => [p.problemNumber, p.solutions])).toEqual([[1, 1]])
  })
})
