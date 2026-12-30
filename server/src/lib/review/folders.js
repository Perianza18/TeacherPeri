// ---------------------------------------------------------------------------
// Panel › Edición › Carpetas: editors and admins reorganize the exam folder
// tree (approved and pending folders). Renaming is renameFolder in
// ./service.js; this file adds create, move, merge and delete.
//
// Same contract as the rest of the review service: every action takes
// { apply } and returns `changes`, plain Spanish lines the confirmation shows.
// With apply=false nothing is written. Every applied action:
//   - keeps the sibling-name rule of Category.js,
//   - moves the automatic credit of the problems along with the path
//     (lib/folderMoves.js),
//   - runs syncFolderExams on the folders it touched, so Exámenes stays right,
//   - is recorded in «Cambios de editores» and, when an editor does it,
//     notifies the admins (lib/activity.js).
// Nothing is ever hard-deleted: an emptied or deleted folder is hidden the
// way examRepair.js does it (reviewStatus 'rejected' + reviewReason).
// ---------------------------------------------------------------------------

import mongoose from 'mongoose'
import Category from '../../models/Category.js'
import Exam from '../../models/Exam.js'
import Problem from '../../models/Problem.js'
import ProblemSubmission from '../../models/ProblemSubmission.js'
import { recordReview } from '../activity.js'
import { folderPath, parseFolderName } from '../examFolders.js'
import { examFolderMap, folderAndDescendants, syncFolderExams } from '../examSync.js'
import {
  applyProblemUpdates, codeList, folderLabel, problemUpdatesFor, siblingNamed, updateLines, withFolders,
} from '../folderMoves.js'
import { ReviewError, assertReviewer, decision } from './service.js'

const PERMISSION = 'folders:edit'
const isId = (value) => typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
const live = (map) => [...map.values()].filter((folder) => folder.kind === 'exam' && folder.reviewStatus !== 'rejected')
const childrenOf = (id, map) => live(map).filter((folder) => String(folder.parent ?? '') === String(id))
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`

// A live exam folder by id. `root` says whether «Exámenes» itself is allowed.
function folderIn(map, ref, { root = false, approved = false, what = 'Esa carpeta' } = {}) {
  const folder = isId(String(ref ?? '')) ? map.get(String(ref)) : null
  if (!folder || folder.kind !== 'exam' || folder.reviewStatus === 'rejected') throw new ReviewError(`${what} no existe.`)
  if (!root && !folder.parent) throw new ReviewError('La carpeta «Exámenes» no se puede cambiar.')
  if (approved && folder.reviewStatus === 'pending') throw new ReviewError('Esa carpeta todavía está en revisión. Elige una carpeta aprobada.')
  return folder
}

// What the folder holds: live subfolders, problems (deleted ones too) and
// proposals still waiting in Revisión.
async function contentsOf(folder, map) {
  const [problems, pending] = await Promise.all([
    Problem.countDocuments({ categories: folder._id }),
    ProblemSubmission.countDocuments({ status: 'pending', 'proposed.examFolder': folder._id }),
  ])
  return { subfolders: childrenOf(folder._id, map).length, problems, pending }
}

// Exámenes cards to refresh after a change, read in the new tree: `deep`
// folders and everything below them (their paths changed), plus `shallow`
// folders on their own (they gained or lost content).
async function syncAfter(deep, shallow = []) {
  const map = await examFolderMap()
  const all = new Set(shallow.filter(Boolean).map(String))
  for (const id of deep.filter(Boolean)) for (const inner of folderAndDescendants(id, map)) all.add(inner)
  return syncFolderExams([...all], { foldersById: map })
}

const hide = (folder, reviewer, reason) => Category.updateOne(
  { _id: folder._id },
  { $set: { reviewStatus: 'rejected', reviewReason: reason, reviewedBy: reviewer._id, reviewedAt: new Date() } },
)

// --- create --------------------------------------------------------------------

export const createFolder = (options) => decision(options, create)

async function create({ parent, name, reviewer, apply = false }) {
  assertReviewer(reviewer, PERMISSION)
  const parsed = parseFolderName(name)
  if (parsed.error) throw new ReviewError(parsed.error)
  const map = await examFolderMap()
  const host = folderIn(map, parent, { root: true, what: 'La carpeta de destino' })
  if (siblingNamed(parsed.name, host._id, map)) throw new ReviewError(`Ya existe una carpeta llamada «${parsed.name}» dentro de «${host.name}».`)
  const path = [...folderPath(host._id, map), parsed.name].join(' › ')
  const changes = [`Crear la carpeta «${path}».`]
  let folder = null
  if (apply) {
    const now = new Date()
    const doc = await Category.create({ name: parsed.name, parent: host._id, kind: 'exam', reviewStatus: 'approved', createdBy: reviewer._id, reviewedBy: reviewer._id, reviewedAt: now })
    folder = { _id: doc._id, name: doc.name, parent: doc.parent, reviewStatus: doc.reviewStatus }
    await recordReview({ targetType: 'folder', target: doc._id, targetLabel: `«${path}»`, reviewer, action: 'created', summary: `la carpeta de examen «${path}».` })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes, folder }
}

// --- move ----------------------------------------------------------------------

export const moveFolder = (options) => decision(options, move)

async function move({ ref, parent, reviewer, apply = false }) {
  assertReviewer(reviewer, PERMISSION)
  const map = await examFolderMap()
  const folder = folderIn(map, ref)
  const host = folderIn(map, parent, { root: true, approved: true, what: 'La carpeta de destino' })
  if (String(host._id) === String(folder.parent)) throw new ReviewError(`«${folder.name}» ya está dentro de «${host.name}».`)
  const inside = folderAndDescendants(folder._id, map)
  if (inside.includes(String(host._id))) throw new ReviewError('No puedes mover una carpeta dentro de sí misma ni dentro de una de sus subcarpetas.')
  if (siblingNamed(folder.name, host._id, map, [folder._id])) throw new ReviewError(`«${host.name}» ya tiene una carpeta llamada «${folder.name}». Renombra una o fusiónalas.`)

  const after = withFolders(map, { [folder._id]: { parent: host._id } })
  const updates = await problemUpdatesFor(inside, map, after)
  const before = folderPath(folder._id, map).join(' › ')
  const changes = [
    `Mover «${before}» a ${folderLabel(host._id, map)}: queda ${folderLabel(folder._id, after)}.`,
    ...updateLines(updates),
    `Las tarjetas de Exámenes de ${folderLabel(folder._id, after)}${inside.length > 1 ? ' y sus subcarpetas' : ''} se actualizan.`,
  ]
  if (apply) {
    const doc = await Category.findById(folder._id)
    doc.parent = host._id
    await doc.save()
    await applyProblemUpdates(updates)
    await syncAfter([folder._id], [folder.parent, host._id])
    await recordReview({ targetType: 'folder', target: folder._id, targetLabel: `«${before}»`, reviewer, action: 'moved', summary: `la carpeta de examen «${before}» a ${folderLabel(host._id, map)}.` })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

// --- merge -----------------------------------------------------------------------

export const mergeFolder = (options) => decision(options, merge)

// Moves every problem, exam, pending proposal and subfolder of `ref` into
// `into`, then hides the emptied folder. Also what «Eliminar» does for a
// folder that is not empty (action 'deleted').
async function merge({ ref, into, reviewer, apply = false, action = 'merged' }) {
  assertReviewer(reviewer, PERMISSION)
  const map = await examFolderMap()
  const source = folderIn(map, ref)
  const target = folderIn(map, into, { approved: true, what: 'La carpeta de destino' })
  if (String(source._id) === String(target._id)) throw new ReviewError('Elige otra carpeta de destino.')
  const inside = folderAndDescendants(source._id, map)
  if (inside.includes(String(target._id))) throw new ReviewError('No puedes pasar el contenido a una carpeta que está dentro de ella.')
  const children = childrenOf(source._id, map)
  const clashes = children.filter((child) => siblingNamed(child.name, target._id, map, [child._id]))
  if (clashes.length) {
    throw new ReviewError(`«${target.name}» ya tiene ${clashes.length === 1 ? 'una carpeta llamada' : 'carpetas llamadas'} ${clashes.map((c) => `«${c.name}»`).join(', ')}. Fusiona o renombra esas subcarpetas primero.`)
  }

  const edits = Object.fromEntries(children.map((child) => [child._id, { parent: target._id }]))
  const after = withFolders(map, edits)
  const updates = await problemUpdatesFor(inside, map, after, new Map([[String(source._id), String(target._id)]]))
  const moving = updates.filter((u) => u.from === String(source._id))
  const [linked, targetExam, pending] = await Promise.all([
    Exam.find({ categories: source._id }).sort({ createdAt: 1 }).select('_id').lean(),
    Exam.exists({ categories: target._id }),
    ProblemSubmission.countDocuments({ status: 'pending', 'proposed.examFolder': source._id }),
  ])
  const relink = linked.length && !targetExam ? linked[0] : null

  const sourceLabel = folderLabel(source._id, map)
  const targetLabel = folderLabel(target._id, map)
  const changes = [
    action === 'deleted' ? `Eliminar ${sourceLabel}: todo su contenido pasa a ${targetLabel}.` : `Fusionar ${sourceLabel} con ${targetLabel}.`,
    ...(moving.length ? [`Pasar ${plural(moving.length, 'problema', 'problemas')} a ${targetLabel}: ${codeList(moving.map((u) => u.problem.codigo))}.`] : []),
    ...(children.length ? [`Pasar ${plural(children.length, 'subcarpeta', 'subcarpetas')} a ${targetLabel}: ${children.map((c) => `«${c.name}»`).join(', ')}.`] : []),
    ...(pending ? [`${plural(pending, 'envío pendiente pasa', 'envíos pendientes pasan')} a ${targetLabel}.`] : []),
    ...(relink ? [`El examen de ${sourceLabel} pasa a ${targetLabel}.`] : []),
    ...(linked.length && !relink ? [`El examen de ${sourceLabel} deja de publicarse: ${targetLabel} ya tiene el suyo.`] : []),
    ...updateLines(updates),
    `Ocultar ${sourceLabel} (no se borra).`,
    `Las tarjetas de Exámenes de ${targetLabel} y de lo que hay dentro se actualizan.`,
  ]
  if (apply) {
    for (const child of children) {
      const doc = await Category.findById(child._id)
      doc.parent = target._id
      await doc.save()
    }
    await applyProblemUpdates(updates)
    if (relink) await Exam.updateOne({ _id: relink._id, categories: source._id }, { $set: { 'categories.$': target._id } })
    if (pending) await ProblemSubmission.updateMany({ status: 'pending', 'proposed.examFolder': source._id }, { $set: { 'proposed.examFolder': target._id } })
    const where = folderPath(target._id, map).slice(1).join(' › ')
    await hide(source, reviewer, action === 'deleted'
      ? `Eliminada por @${reviewer.username}; su contenido pasó a «${where}».`
      : `Se unió con la carpeta «${where}».`)
    await syncAfter([source._id, ...children.map((child) => child._id)], [target._id])
    await recordReview({
      targetType: 'folder', target: source._id, targetLabel: sourceLabel, reviewer, action,
      summary: action === 'deleted' ? `la carpeta de examen ${sourceLabel}; su contenido pasó a ${targetLabel}.` : `la carpeta de examen ${sourceLabel} con ${targetLabel}.`,
    })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

// --- delete ----------------------------------------------------------------------

export const deleteFolder = (options) => decision(options, remove)

// An empty folder is hidden. One with problems, subfolders or pending
// proposals needs a destination (`into`): then it is a merge, so no problem
// is ever left without a folder.
async function remove({ ref, into, reviewer, apply = false }) {
  assertReviewer(reviewer, PERMISSION)
  const map = await examFolderMap()
  const folder = folderIn(map, ref)
  const contents = await contentsOf(folder, map)
  const busy = contents.subfolders + contents.problems + contents.pending
  if (busy && !into) {
    const parts = [
      contents.problems && plural(contents.problems, 'problema', 'problemas'),
      contents.subfolders && plural(contents.subfolders, 'subcarpeta', 'subcarpetas'),
      contents.pending && plural(contents.pending, 'envío pendiente', 'envíos pendientes'),
    ].filter(Boolean)
    throw new ReviewError(`La carpeta tiene ${parts.join(', ')}. Elige a qué carpeta pasan antes de eliminarla.`)
  }
  if (busy) return merge({ ref, into, reviewer, apply, action: 'deleted' })

  const label = folderLabel(folder._id, map)
  const exam = await Exam.exists({ categories: folder._id, publicationStatus: 'published' })
  const changes = [`Ocultar ${label} (no se borra).`, ...(exam ? ['Su examen deja de publicarse.'] : [])]
  if (apply) {
    await hide(folder, reviewer, `Eliminada por @${reviewer.username}.`)
    await syncAfter([folder._id])
    await recordReview({ targetType: 'folder', target: folder._id, targetLabel: label, reviewer, action: 'deleted', summary: `la carpeta de examen ${label}.` })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

// --- the tree ---------------------------------------------------------------------

// Every live exam folder with what it holds directly, for Panel › Edición.
export async function folderTree() {
  const folders = await Category.find({ kind: 'exam', reviewStatus: { $ne: 'rejected' } }).sort({ name: 1 }).populate('createdBy', 'username').lean()
  const ids = folders.map((folder) => folder._id)
  const [problems, exams] = await Promise.all([
    Problem.aggregate([
      { $match: { categories: { $in: ids }, deletedAt: null } },
      { $unwind: '$categories' },
      { $match: { categories: { $in: ids } } },
      { $group: { _id: '$categories', count: { $sum: 1 } } },
    ]),
    Exam.find({ categories: { $in: ids }, publicationStatus: 'published' }).select('categories').lean(),
  ])
  const counts = new Map(problems.map((row) => [String(row._id), row.count]))
  const withExam = new Set(exams.flatMap((exam) => exam.categories.map(String)))
  return folders.map((folder) => ({
    _id: String(folder._id),
    name: folder.name,
    parent: folder.parent ? String(folder.parent) : null,
    reviewStatus: folder.reviewStatus ?? 'approved',
    createdBy: folder.createdBy?.username ?? null,
    problems: counts.get(String(folder._id)) || 0,
    exam: withExam.has(String(folder._id)),
  }))
}
