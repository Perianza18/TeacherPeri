// ---------------------------------------------------------------------------
// Panel › Edición (editors and admins): fix content that is already approved
// or still pending, from the Panel instead of from the public pages.
//
// GET  /api/edicion/folders                 every exam folder (approved + pending) with its direct problem count
// POST /api/edicion/folders                 { name, parent, apply }        create a subfolder (approved)
// POST /api/edicion/folders/:id/rename      { name, apply }
// POST /api/edicion/folders/:id/move        { parent, apply }              block moving into itself or below itself
// POST /api/edicion/folders/:id/merge       { into, apply }                its problems, exams and subfolders go to `into`
// POST /api/edicion/folders/:id/delete      { into?, apply }               empty: hidden; else `into` is required (a merge)
// GET  /api/edicion/problems?q=&folder=     search by statement, folder, author or code (any status, not deleted),
//                                           with how many published community solutions each has
// GET  /api/edicion/solutions?q=&problem=   published community solutions, by problem text or author, or of one problem
//
// Every POST is a dry run unless `apply` is true: the screen first shows the
// returned `changes`, then sends the same request with apply: true. The
// service (server/src/lib/review/folders.js) checks the permission again,
// records the action in «Cambios de editores» and notifies the admins.
// Problems open in the existing editor (/api/editor/problems/:id) and
// solutions use /api/solutions/:id (PUT edits, DELETE deletes with a reason).
// ---------------------------------------------------------------------------

import { Router } from 'express'
import mongoose from 'mongoose'
import Problem from '../models/Problem.js'
import SolutionProposal from '../models/SolutionProposal.js'
import User from '../models/User.js'
import { normalizeSlug } from '../models/content.js'
import { requireAuth, requirePermission } from '../middleware/auth.js'
import { folderPath } from '../lib/examFolders.js'
import { examFolderMap, folderAndDescendants } from '../lib/examSync.js'
import { PERSON_FIELDS, personView } from '../lib/personView.js'
import { ReviewError, renameFolder } from '../lib/review/service.js'
import { createFolder, deleteFolder, folderTree, mergeFolder, moveFolder } from '../lib/review/folders.js'
import { publishedImages, publishedText } from '../lib/review/solutions.js'

const router = Router()
const isId = (value) => typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
const LIMIT = 50
const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

router.use(requireAuth)

async function actor(req) {
  return User.findById(req.userId).select('username email role').lean()
}

async function run(res, action) {
  try {
    return res.json(await action())
  } catch (error) {
    if (error instanceof ReviewError) {
      const permission = /does not have permission/.test(error.message)
      const message = /^No exam folder matches/.test(error.message) ? 'Esa carpeta no existe.' : error.message
      return res.status(permission ? 403 : 400).json({ error: permission ? 'No tienes permiso para hacer esto.' : message })
    }
    if (error.name === 'ValidationError') return res.status(409).json({ error: Object.values(error.errors)[0]?.message || 'No se pudo guardar.' })
    throw error
  }
}

const apply = (req) => req.body?.apply === true
const folderId = (req, res, next) => (isId(req.params.id) ? next() : res.status(404).json({ error: 'Esa carpeta no existe.' }))

// --- carpetas ------------------------------------------------------------------

router.get('/folders', requirePermission('folders:edit'), async (_req, res) => {
  res.json(await folderTree())
})

router.post('/folders', requirePermission('folders:edit'), async (req, res) => {
  return run(res, async () => {
    const result = await createFolder({ parent: req.body?.parent, name: req.body?.name, reviewer: await actor(req), apply: apply(req) })
    if (result.folder) res.status(201)
    return result
  })
})

router.post('/folders/:id/rename', requirePermission('folders:edit'), folderId, async (req, res) => {
  return run(res, async () => renameFolder({ ref: req.params.id, name: req.body?.name, reviewer: await actor(req), apply: apply(req) }))
})

router.post('/folders/:id/move', requirePermission('folders:edit'), folderId, async (req, res) => {
  return run(res, async () => moveFolder({ ref: req.params.id, parent: req.body?.parent, reviewer: await actor(req), apply: apply(req) }))
})

router.post('/folders/:id/merge', requirePermission('folders:edit'), folderId, async (req, res) => {
  return run(res, async () => mergeFolder({ ref: req.params.id, into: req.body?.into, reviewer: await actor(req), apply: apply(req) }))
})

router.post('/folders/:id/delete', requirePermission('folders:edit'), folderId, async (req, res) => {
  const into = isId(req.body?.into) ? req.body.into : undefined
  return run(res, async () => deleteFolder({ ref: req.params.id, into, reviewer: await actor(req), apply: apply(req) }))
})

// --- problemas -------------------------------------------------------------------

function searchText(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim().slice(0, 100) : ''
}

// Folders whose path (below «Exámenes») contains the words, and everything below them.
function foldersMatching(text, map) {
  const wanted = normalizeSlug(text)
  if (!wanted) return []
  const ids = new Set()
  for (const folder of map.values()) {
    if (!folder.parent || folder.reviewStatus === 'rejected') continue
    if (normalizeSlug(folderPath(folder._id, map).slice(1).join(' ')).includes(wanted)) {
      for (const id of folderAndDescendants(folder._id, map)) ids.add(id)
    }
  }
  return [...ids]
}

async function usersMatching(text) {
  const name = text.replace(/^@/, '')
  if (name.length < 2) return []
  const users = await User.find({ username: new RegExp(`^${escape(name)}`, 'i') }).select('_id').limit(50).lean()
  return users.map((user) => user._id)
}

const examFolderOf = (problem, map) => (problem.categories || []).map(String).find((id) => map.get(id)?.kind === 'exam') || null

// Editors never see internal codes: a problem is named by its exam folder and
// number («USAMO › USAMO 2021 · Problema 1»), or by its title.
function problemPlace(problem, map) {
  const folder = examFolderOf(problem, map)
  return {
    titulo: problem.titulo,
    problemNumber: problem.problemNumber ?? null,
    folder: folder ? { _id: folder, path: folderPath(folder, map).slice(1) } : null,
  }
}

router.get('/problems', requirePermission('content:edit-any'), async (req, res) => {
  const q = searchText(req.query.q)
  const folder = isId(req.query.folder) ? String(req.query.folder) : null
  if (!q && !folder) return res.json({ items: [], more: false })
  const map = await examFolderMap()
  const filter = { deletedAt: null }
  if (folder) filter.categories = { $in: folderAndDescendants(folder, map) }
  if (q) {
    const pattern = new RegExp(escape(q), 'i')
    const [authors, folders] = await Promise.all([usersMatching(q), Promise.resolve(foldersMatching(q, map))])
    filter.$or = [
      { codigo: new RegExp(`^${escape(q)}`, 'i') },
      { titulo: pattern },
      { enunciado: pattern },
      ...(folders.length ? [{ categories: { $in: folders } }] : []),
      ...(authors.length ? [{ author: { $in: authors } }] : []),
    ]
  }
  const rows = await Problem.find(filter).sort(folder && !q ? { problemNumber: 1, codigo: 1 } : { codigo: 1 }).limit(LIMIT + 1)
    .select('codigo titulo enunciado categories author publicationStatus problemNumber').populate('author', 'username').lean()
  const shown = rows.slice(0, LIMIT)
  const counts = await SolutionProposal.aggregate([
    { $match: { status: 'approved', problem: { $in: shown.map((p) => p._id) } } },
    { $group: { _id: '$problem', count: { $sum: 1 } } },
  ])
  const solutions = new Map(counts.map((row) => [String(row._id), row.count]))
  res.json({
    more: rows.length > LIMIT,
    items: shown.map((problem) => ({
      _id: String(problem._id),
      codigo: problem.codigo,
      ...problemPlace(problem, map),
      enunciado: problem.enunciado,
      publicationStatus: problem.publicationStatus ?? 'published',
      author: problem.author?.username ?? null,
      solutions: solutions.get(String(problem._id)) || 0,
    })),
  })
})

// --- soluciones --------------------------------------------------------------------

router.get('/solutions', requirePermission('solutions:edit-any'), async (req, res) => {
  const q = searchText(req.query.q)
  const filter = { status: 'approved' }
  if (isId(req.query.problem)) filter.problem = req.query.problem
  else if (q) {
    const pattern = new RegExp(escape(q), 'i')
    const [problems, authors] = await Promise.all([
      Problem.find({ deletedAt: null, $or: [{ codigo: new RegExp(`^${escape(q)}`, 'i') }, { titulo: pattern }, { enunciado: pattern }] }).select('_id').limit(500).lean(),
      usersMatching(q),
    ])
    filter.$or = [{ problem: { $in: problems.map((p) => p._id) } }, { author: { $in: authors } }]
  }
  const rows = await SolutionProposal.find(filter).sort({ reviewedAt: -1 }).limit(LIMIT + 1)
    .populate('author', PERSON_FIELDS).populate('problem', 'codigo titulo categories problemNumber deletedAt').lean()
  const map = await examFolderMap()
  res.json({
    more: rows.length > LIMIT,
    items: rows.slice(0, LIMIT).map((row) => ({
      id: String(row._id),
      body: publishedText(row),
      images: publishedImages(row),
      approvedAt: row.reviewedAt,
      edited: row.editedAt ? { at: row.editedAt } : null,
      author: row.author ? personView(row.author) : null,
      problem: row.problem ? { _id: String(row.problem._id), codigo: row.problem.codigo, ...problemPlace(row.problem, map), deleted: Boolean(row.problem.deletedAt) } : null,
    })),
  })
})

export default router
