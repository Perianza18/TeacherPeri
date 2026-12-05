// ---------------------------------------------------------------------------
// «Proponer una solución» (SolutionProposal).
//
// GET  /api/solutions/problem/:problemId   public: approved solutions of a published problem, oldest first
//                                          (the author also sees their own edit waiting in Revisión)
// POST /api/solutions                      signed in: { problemId, body }; goes to Revisión
// GET  /api/solutions/mine                 signed in: their own proposals, newest first (Mis envíos)
// DELETE /api/solutions/:id                signed in: withdraw their own pending proposal, or delete a
//                                          published one: their own, or anyone's as an editor or admin
//                                          ({ reason } required then; the author is told)
// PUT  /api/solutions/:id                  editors and admins: { body }; changes a published solution at once
// POST /api/solutions/:id/edit             the author only: { body }; their change goes to Revisión as an
//                                          «Edición» (the published text stays until it is approved)
// GET  /api/solutions/pending              editors and admins: new solutions and edits waiting in Revisión
// POST /api/solutions/:id/approve          editors and admins: { body?, message?, version? }
// POST /api/solutions/:id/reject           editors and admins: { reason, message?, version? }
//                                          (for an edit, `version` is the edit's createdAt from /pending)
//
// Only an accepted solution counts for points (server/src/lib/levels.js).
// ---------------------------------------------------------------------------

import { Router } from 'express'
import mongoose from 'mongoose'
import Problem from '../models/Problem.js'
import SolutionProposal from '../models/SolutionProposal.js'
import User from '../models/User.js'
import { publishedOrLegacyProblemQuery } from '../models/content.js'
import { requireAuth, requirePermission } from '../middleware/auth.js'
import { optionalAuth } from '../middleware/optionalAuth.js'
import { hasErrors, solutionFindings } from '../lib/review/checks.js'
import { ReviewError } from '../lib/review/service.js'
import {
  SolutionEditError, approveSolution, checkedSolutionImages, deletePublishedSolution, editPublishedSolution, listPendingSolutions, proposeSolutionEdit, pendingSolutionEdit, publishedImages, publishedText, rejectSolution, solutionText,
} from '../lib/review/solutions.js'
import { PERSON_FIELDS, personView } from './profiles.routes.js'

const router = Router()
const isId = (value) => typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
const GONE = 'Esa solución ya no está en revisión. Recarga la página.'

router.get('/problem/:problemId', optionalAuth, async (req, res) => {
  const { problemId } = req.params
  if (!isId(problemId) || !await Problem.exists({ _id: problemId, ...publishedOrLegacyProblemQuery() })) return res.status(404).json({ error: 'Ese problema no existe.' })
  const rows = await SolutionProposal.find({ problem: problemId, status: 'approved' }).sort({ reviewedAt: 1 }).limit(50)
    .populate('author', PERSON_FIELDS).lean()
  res.json({
    items: rows.map((row) => {
      const own = req.userId && row.author && String(row.author._id) === String(req.userId)
      return {
        id: String(row._id),
        body: publishedText(row),
        images: publishedImages(row),
        approvedAt: row.reviewedAt,
        author: row.author ? personView(row.author) : null,
        edited: row.editedAt ? { at: row.editedAt } : null,
        // Only the author sees their own edit waiting in Revisión.
        ...(own ? { mine: true, pendingEdit: pendingSolutionEdit(row) } : {}),
      }
    }),
  })
})

router.use(requireAuth)

router.post('/', requirePermission('solutions:propose'), async (req, res) => {
  const { problemId } = req.body ?? {}
  if (!isId(problemId)) return res.status(400).json({ error: 'No se puede proponer una solución para ese problema.' })
  let body
  try {
    body = solutionText(req.body?.body)
  } catch (error) {
    if (!(error instanceof ReviewError)) throw error
    return res.status(400).json({ error: error.message })
  }
  const findings = solutionFindings(body)
  if (hasErrors(findings)) return res.status(400).json({ error: findings.find((f) => f.level === 'error').message, findings })
  if (!await Problem.exists({ _id: problemId, ...publishedOrLegacyProblemQuery() })) return res.status(404).json({ error: 'Ese problema no existe.' })
  try {
    const images = await checkedSolutionImages(req.body?.images, { userId: req.userId })
    const proposal = await SolutionProposal.create({ problem: problemId, author: req.userId, body, images })
    res.status(201).json({ id: String(proposal._id), status: proposal.status, createdAt: proposal.createdAt })
  } catch (error) {
    if (error instanceof SolutionEditError) return res.status(error.status).json({ error: error.message })
    if (error.code === 11000) return res.status(409).json({ error: 'Ya tienes una solución en revisión para este problema. Espera a que la revisemos.' })
    throw error
  }
})

router.get('/mine', async (req, res) => {
  const rows = await SolutionProposal.find({ author: req.userId, status: { $ne: 'withdrawn' }, $or: [{ status: { $ne: 'deleted' } }, { deletedBy: { $ne: req.userId } }] }).sort({ createdAt: -1 }).limit(200).populate('problem', 'codigo titulo').lean()
  res.json(rows.map((row) => ({
    id: String(row._id),
    status: row.status,
    reason: (row.status === 'deleted' ? row.deleteReason : row.reason) ?? null,
    createdAt: row.createdAt,
    reviewedAt: row.reviewedAt ?? null,
    body: row.body,
    publishedBody: row.status === 'approved' ? publishedText(row) : null,
    publishedImages: row.status === 'approved' ? publishedImages(row) : [],
    pendingEdit: pendingSolutionEdit(row),
    editRejection: row.editRejection?.reason ? { reason: row.editRejection.reason, at: row.editRejection.at } : null,
    problem: row.problem ? { id: String(row.problem._id), label: row.problem.titulo || row.problem.codigo, href: `/entrenamiento/problemas/${row.problem._id}` } : null,
  })))
})

router.delete('/:id', async (req, res) => {
  if (!isId(req.params.id)) return res.status(404).json({ error: GONE })
  const result = await SolutionProposal.updateOne({ _id: req.params.id, author: req.userId, status: 'pending' }, { $set: { status: 'withdrawn' } })
  if (result.modifiedCount) return res.json({ id: req.params.id, status: 'withdrawn' })
  if (!await SolutionProposal.exists({ _id: req.params.id, status: 'approved' })) return res.status(404).json({ error: GONE })
  const actor = await User.findById(req.userId).select('username role').lean()
  return edit(res, () => deletePublishedSolution({ id: req.params.id, actor, reason: req.body?.reason }))
})

async function edit(res, action) {
  try {
    res.json(await action())
  } catch (error) {
    if (!(error instanceof SolutionEditError)) throw error
    res.status(error.status).json({ error: error.message, ...(error.findings.length ? { findings: error.findings } : {}) })
  }
}

router.put('/:id', requirePermission('solutions:edit-any'), async (req, res) => {
  const editor = await User.findById(req.userId).select('username role').lean()
  return edit(res, () => editPublishedSolution({ id: req.params.id, editor, input: req.body?.body, imageInput: req.body?.images }))
})

router.post('/:id/edit', async (req, res) => edit(res, () => proposeSolutionEdit({ id: req.params.id, userId: req.userId, input: req.body?.body, imageInput: req.body?.images })))

router.get('/pending', requirePermission('solutions:review'), async (req, res) => {
  res.json({ items: await listPendingSolutions() })
})

async function decide(req, res, action) {
  if (!isId(req.params.id)) return res.status(404).json({ error: GONE })
  const reviewer = await User.findById(req.userId).select('username role').lean()
  try {
    const version = typeof req.body?.version === 'string' ? req.body.version : undefined
    const result = await action({ ref: req.params.id, reviewer, input: req.body?.body, removeImages: req.body?.removeImages, reason: req.body?.reason, message: req.body?.message, version, apply: true })
    res.json({ id: req.params.id, changes: result.changes })
  } catch (error) {
    if (!(error instanceof ReviewError)) throw error
    if (/No pending solution/.test(error.message)) return res.status(404).json({ error: GONE })
    if (!reviewer || /does not have permission/.test(error.message)) return res.status(403).json({ error: 'No tienes permiso para hacer esto.' })
    if (/reason/.test(error.message)) return res.status(400).json({ error: 'Escribe el motivo (mínimo 5 caracteres). La persona lo leerá.' })
    if (/^La edición cambió/.test(error.message)) return res.status(409).json({ error: error.message })
    if (/^The problem was deleted/.test(error.message)) return res.status(400).json({ error: 'La persona autora eliminó este problema; no hay nada que aprobar.' })
    if (error.findings.length) return res.status(400).json({ error: 'Corrige estos puntos antes de aprobar.', findings: error.findings })
    res.status(400).json({ error: error.message })
  }
}

router.post('/:id/approve', requirePermission('solutions:review'), (req, res) => decide(req, res, approveSolution))
router.post('/:id/reject', requirePermission('solutions:review'), (req, res) => decide(req, res, rejectSolution))

export default router
