// ---------------------------------------------------------------------------
// Review of proposed solutions («Proponer una solución», SolutionProposal).
// Same shape as service.js: each action takes { apply } and returns the
// `changes` it makes; with apply=false nothing is written.
//
// Approving publishes the solution on the problem page with credit to its
// author, tells them, records it in «Cambios de editores» and refreshes their
// points and badges (an accepted solution is worth points, lib/levels.js).
//
// Edits of a published solution:
// - an editor or admin changes it in place (editPublishedSolution): no
//   review; the author is told and admins see it in «Cambios de editores».
// - the author proposes a change (proposeSolutionEdit): it waits in Revisión
//   as an «Edición» next to new solutions and goes through the same
//   approve/reject actions (same id as the published solution). Approving
//   overwrites the published text in place; the id, comments, points and
//   credit stay. Rejecting leaves the published text as it was.
// Deleting a published solution (deletePublishedSolution): its author, or an
// editor or admin with a reason the author is told. It leaves the page and
// stops counting for points.
// ---------------------------------------------------------------------------

import mongoose from 'mongoose'
import Problem from '../../models/Problem.js'
import SolutionProposal, { SOLUTION_PROPOSAL_MIN, SOLUTION_REASON_MAX } from '../../models/SolutionProposal.js'
import User from '../../models/User.js'
import { recordReview } from '../activity.js'
import { recordRevision } from '../contentEdits.js'
import { can } from '../permissions.js'
import { assertUsableImages, ImageError, imageUrl, parseImageList } from '../images.js'
import { ReviewError, assertReviewer, decision, messageForAuthor, notifyAuthor, refreshPoints } from './service.js'
import { hasErrors, SOLUTION_MAX, solutionFindings } from './checks.js'

const isId = (value) => typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
const problemLabel = (problem) => `${problem?.codigo ?? 'Problema'} «${problem?.titulo ?? ''}»`
const problemLink = (problem) => `/entrenamiento/problemas/${problem._id}`

export const publishedText = (proposal) => proposal.reviewedBody ?? proposal.body
const imageViews = (images = []) => images.map(({ image, alt }) => ({
  image: String(image), alt, placement: 'solution', url: imageUrl(image),
}))
export const publishedImages = (proposal) => imageViews(proposal.reviewedImages ?? proposal.images)
const pendingImages = (proposal) => imageViews(proposal.pendingEdit?.images ?? proposal.reviewedImages ?? proposal.images)

export function pendingSolutionEdit(proposal) {
  if (!proposal.pendingEdit?.body) return null
  return { body: proposal.pendingEdit.body, images: pendingImages(proposal), createdAt: proposal.pendingEdit.createdAt }
}

export async function checkedSolutionImages(input, options) {
  const { images, error } = parseImageList(input, { communitySolution: true })
  if (error) throw new SolutionEditError(error)
  try {
    await assertUsableImages(images, options)
  } catch (error) {
    if (error instanceof ImageError) throw new SolutionEditError(error.message, error.status)
    throw error
  }
  return images
}

function reviewImages(images, removed) {
  if (removed === undefined) return images
  if (!Array.isArray(removed)
    || removed.length > images.length
    || removed.some((id) => !images.some((entry) => entry.image === id))) {
    throw new ReviewError('La lista de imágenes para quitar no es válida.')
  }
  return images.filter((entry) => !removed.includes(entry.image))
}

const sameImages = (a, b) => a.length === b.length && a.every((entry, index) => entry.image === b[index].image && entry.alt === b[index].alt)
const PENDING_EDIT = { status: 'approved', 'pendingEdit.body': { $exists: true } }

// A new solution waiting in Revisión, or a published one with an author's
// edit waiting (same id). A solution is never both.
async function findPending(ref) {
  const proposal = isId(ref) ? await SolutionProposal.findOne({ _id: ref, $or: [{ status: 'pending' }, PENDING_EDIT] }) : null
  if (!proposal) throw new ReviewError(`No pending solution matches «${ref}».`)
  return proposal
}

const isEdit = (proposal) => proposal.status === 'approved' && Boolean(proposal.pendingEdit?.body)

// Pending proposals and pending edits for Revisión, oldest first, with the
// problem to compare. An edit also carries the published text it replaces.
export async function listPendingSolutions() {
  const rows = await SolutionProposal.find({ $or: [{ status: 'pending' }, PENDING_EDIT] }).limit(500)
    .populate('author', 'username').populate('problem', 'codigo titulo enunciado solution').lean()
  const items = rows.map((row) => {
    const edit = isEdit(row)
    const body = edit ? row.pendingEdit.body : row.body
    return {
      id: String(row._id),
      kind: edit ? 'edit' : 'new',
      author: row.author?.username ?? null,
      createdAt: edit ? row.pendingEdit.createdAt : row.createdAt,
      body,
      images: edit ? pendingImages(row) : imageViews(row.images),
      ...(edit ? {
        version: row.pendingEdit.createdAt,
        current: publishedText(row),
        currentImages: publishedImages(row),
        base: row.pendingEdit.baseBody || publishedText(row),
        conflict: Boolean(row.pendingEdit.conflict),
      } : {}),
      findings: solutionFindings(body),
      problem: row.problem ? {
        id: String(row.problem._id),
        codigo: row.problem.codigo,
        titulo: row.problem.titulo,
        enunciado: row.problem.enunciado,
        hasSolution: Boolean(row.problem.solution),
      } : null,
    }
  })
  return items.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
}

export function solutionText(input) {
  const body = typeof input === 'string' ? input : ''
  if (body.trim().length < SOLUTION_PROPOSAL_MIN) throw new ReviewError(`Explica tu solución con un poco más de detalle (mínimo ${SOLUTION_PROPOSAL_MIN} caracteres).`)
  if (body.length > SOLUTION_MAX) throw new ReviewError(`La solución no puede pasar de ${SOLUTION_MAX} caracteres.`)
  return body
}

async function saveDecision(proposal, reviewer, fields) {
  const result = await SolutionProposal.updateOne({ _id: proposal._id, status: 'pending' }, {
    $set: { ...fields, reviewedBy: reviewer._id, reviewedAt: new Date() },
  }, { runValidators: true })
  if (!result.matchedCount) throw new ReviewError(`No pending solution matches «${proposal._id}».`)
}

export const approveSolution = (options) => decision(options, approve)
export const rejectSolution = (options) => decision(options, reject)

async function approve({ ref, reviewer, input, removeImages, message, version, apply = false }) {
  assertReviewer(reviewer, 'solutions:review')
  const proposal = await findPending(ref)
  if (isEdit(proposal)) return approveEdit({ proposal, reviewer, input, removeImages, message, version, apply })
  const problem = await Problem.findById(proposal.problem).select('codigo titulo deletedAt').lean()
  if (!problem || problem.deletedAt) throw new ReviewError('The problem was deleted; nothing to approve.')
  const body = input === undefined ? proposal.body : solutionText(input)
  const images = reviewImages(imageViews(proposal.images), removeImages)
  const note = messageForAuthor(message ?? '')
  const findings = solutionFindings(body)
  if (hasErrors(findings)) throw new ReviewError('Fix the errors before approving.', findings)
  const author = await User.findById(proposal.author).select('username').lean()
  const changes = [`publish the solution of @${author?.username ?? 'cuenta eliminada'} on ${problemLabel(problem)} and notify them`]
  if (apply) {
    await saveDecision(proposal, reviewer, {
      status: 'approved', authorMessage: note,
      ...(body !== proposal.body ? { reviewedBody: body } : {}),
      ...(removeImages?.length ? { reviewedImages: images } : {}),
    })
    await notifyAuthor(proposal.author, 'solution-approved', problem._id,
      `¡Aceptamos tu solución de ${problemLabel(problem)}! Ya está publicada con tu nombre.`, { note, link: problemLink(problem) })
    await recordReview({
      targetType: 'problem', target: problem._id, targetLabel: problemLabel(problem), reviewer, action: 'approved',
      summary: `la solución de @${author?.username ?? 'cuenta eliminada'} para ${problemLabel(problem)}.`,
    })
    await refreshPoints(proposal.author)
  }
  return { mode: apply ? 'applied' : 'dry-run', changes, findings }
}

async function reject({ ref, reviewer, reason, message, version, apply = false }) {
  assertReviewer(reviewer, 'solutions:review')
  const text = typeof reason === 'string' ? reason.trim() : ''
  if (text.length < 5) throw new ReviewError('A rejection needs a reason (at least 5 characters). The author will read it.')
  if (text.length > SOLUTION_REASON_MAX) throw new ReviewError(`The reason cannot exceed ${SOLUTION_REASON_MAX} characters.`)
  const proposal = await findPending(ref)
  if (isEdit(proposal)) return rejectEdit({ proposal, reviewer, text, message, version, apply })
  const note = messageForAuthor(message ?? '')
  const problem = await Problem.findById(proposal.problem).select('codigo titulo').lean()
  const author = await User.findById(proposal.author).select('username').lean()
  const changes = [`reject the solution of @${author?.username ?? 'cuenta eliminada'} on ${problemLabel(problem)} with reason: ${text}`]
  if (apply) {
    await saveDecision(proposal, reviewer, { status: 'rejected', reason: text, authorMessage: note })
    await notifyAuthor(proposal.author, 'solution-rejected', proposal.problem,
      `Tu solución de ${problemLabel(problem)} no se aceptó: ${text}`, { note, link: problem ? problemLink(problem) : null })
    await recordReview({
      targetType: 'problem', target: proposal.problem, targetLabel: problemLabel(problem), reviewer, action: 'rejected',
      summary: `la solución de @${author?.username ?? 'cuenta eliminada'} para ${problemLabel(problem)}.`, note: text,
    })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

// --- edits of a published solution -------------------------------------------

const EDIT_CHANGED = 'La edición cambió mientras la revisabas. Recarga la página para ver la versión más reciente.'

// The reviewer must decide on the edit they saw: if the author replaced it
// meanwhile, `version` (its createdAt) no longer matches.
function checkEditVersion(proposal, version) {
  if (version && new Date(version).getTime() !== new Date(proposal.pendingEdit.createdAt).getTime()) throw new ReviewError(EDIT_CHANGED)
}

async function closeEdit(proposal, fields) {
  const result = await SolutionProposal.updateOne(
    { _id: proposal._id, status: 'approved', 'pendingEdit.createdAt': proposal.pendingEdit.createdAt },
    fields, { runValidators: true },
  )
  if (!result.matchedCount) throw new ReviewError(EDIT_CHANGED)
}

async function approveEdit({ proposal, reviewer, input, removeImages, message, version, apply }) {
  checkEditVersion(proposal, version)
  const problem = await Problem.findById(proposal.problem).select('codigo titulo deletedAt').lean()
  if (!problem || problem.deletedAt) throw new ReviewError('The problem was deleted; nothing to approve.')
  const body = input === undefined ? proposal.pendingEdit.body : solutionText(input)
  const images = reviewImages(pendingImages(proposal), removeImages)
  const note = messageForAuthor(message ?? '')
  const findings = solutionFindings(body)
  if (hasErrors(findings)) throw new ReviewError('Fix the errors before approving.', findings)
  const author = await User.findById(proposal.author).select('username').lean()
  const who = `@${author?.username ?? 'cuenta eliminada'}`
  const changes = [`replace the published solution of ${who} on ${problemLabel(problem)} with their edit and notify them`]
  if (apply) {
    await closeEdit(proposal, {
      $set: { reviewedBody: body, reviewedImages: images, editedAt: new Date() },
      $unset: { pendingEdit: 1, editRejection: 1, editedBy: 1 },
    })
    await notifyAuthor(proposal.author, 'solution-approved', problem._id,
      `Aceptamos los cambios a tu solución de ${problemLabel(problem)}. Ya están publicados.`, { note, link: problemLink(problem) })
    await recordReview({
      targetType: 'problem', target: problem._id, targetLabel: problemLabel(problem), reviewer, action: 'approved',
      summary: `la edición de ${who} a su solución para ${problemLabel(problem)}.`,
    })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes, findings }
}

async function rejectEdit({ proposal, reviewer, text, message, version, apply }) {
  checkEditVersion(proposal, version)
  const note = messageForAuthor(message ?? '')
  const problem = await Problem.findById(proposal.problem).select('codigo titulo').lean()
  const author = await User.findById(proposal.author).select('username').lean()
  const who = `@${author?.username ?? 'cuenta eliminada'}`
  const changes = [`reject the edit of ${who} to their solution on ${problemLabel(problem)} with reason: ${text}`]
  if (apply) {
    await closeEdit(proposal, { $set: { editRejection: { reason: text, at: new Date() } }, $unset: { pendingEdit: 1 } })
    await notifyAuthor(proposal.author, 'solution-rejected', proposal.problem,
      `Los cambios a tu solución de ${problemLabel(problem)} no se aceptaron: ${text} Sigue publicada la versión anterior.`, { note, link: problem ? problemLink(problem) : null })
    await recordReview({
      targetType: 'problem', target: proposal.problem, targetLabel: problemLabel(problem), reviewer, action: 'rejected',
      summary: `la edición de ${who} a su solución para ${problemLabel(problem)}.`, note: text,
    })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

// Thrown to the routes with an HTTP status; messages are for the site (Spanish).
export class SolutionEditError extends Error {
  constructor(message, status = 400, findings = []) {
    super(message)
    this.status = status
    this.findings = findings
  }
}

function checkedBody(input) {
  let body
  try {
    body = solutionText(input)
  } catch (error) {
    if (error instanceof ReviewError) throw new SolutionEditError(error.message)
    throw error
  }
  const findings = solutionFindings(body)
  if (hasErrors(findings)) throw new SolutionEditError(findings.find((f) => f.level === 'error').message, 400, findings)
  return body
}

async function publishedSolution(id) {
  const proposal = isId(id) ? await SolutionProposal.findOne({ _id: id, status: 'approved' }) : null
  if (!proposal) throw new SolutionEditError('Esa solución no existe o todavía no está publicada.', 404)
  return proposal
}

// An editor or admin changes a published solution at once. The author stays
// the credited author; they are told, and admins see it in «Cambios de
// editores». An author's edit waiting in Revisión stays and is flagged.
export const editPublishedSolution = (options) => decision({ ...options, apply: true }, editInPlace)

async function editInPlace({ id, editor, input, imageInput }) {
  const proposal = await publishedSolution(id)
  const body = checkedBody(input)
  const before = publishedText(proposal)
  const beforeImages = publishedImages(proposal)
  const images = imageInput === undefined ? beforeImages : await checkedSolutionImages(imageInput, { userId: editor._id, staff: true })
  const imagesChanged = !sameImages(beforeImages, images)
  if (body === before && !imagesChanged) throw new SolutionEditError('No cambiaste nada.')
  const problem = await Problem.findById(proposal.problem).select('codigo titulo').lean()
  const result = await SolutionProposal.updateOne(
    { _id: proposal._id, status: 'approved', updatedAt: proposal.updatedAt },
    { $set: { reviewedBody: body, ...(imagesChanged ? { reviewedImages: images } : {}), editedBy: editor._id, editedAt: new Date(), ...(proposal.pendingEdit?.body ? { 'pendingEdit.conflict': true } : {}) } },
    { runValidators: true },
  )
  if (!result.matchedCount) throw new SolutionEditError('Alguien más cambió esta solución mientras editabas. Recarga la página y vuelve a intentarlo.', 409)
  const author = await User.findById(proposal.author).select('username').lean()
  const label = problemLabel(problem)
  if (String(proposal.author) !== String(editor._id)) {
    await notifyAuthor(proposal.author, 'solution-edited', proposal.problem,
      `@${editor.username}, del equipo de TeacherPeri, editó tu solución de ${label}. Sigue publicada con tu nombre.`, { link: problem ? problemLink(problem) : null })
  }
  await recordRevision({
    targetType: 'problem', target: proposal.problem, targetLabel: label, editorId: editor._id,
    changes: [
      ...(body === before ? [] : [{ field: 'communitySolution', label: `Solución de @${author?.username ?? 'cuenta eliminada'}`, before, after: body }]),
      ...(imagesChanged ? [{
        field: 'communitySolutionImages', label: 'Imágenes de la solución',
        before: beforeImages.map(({ alt, url }) => `${alt} (${url})`),
        after: imageViews(images).map(({ alt, url }) => `${alt} (${url})`),
      }] : []),
    ],
  })
  return { id: String(proposal._id), body, images: imageViews(images), editedBy: editor.username, conflict: Boolean(proposal.pendingEdit?.body) }
}

// The author proposes a change to their own published solution. It waits in
// Revisión; a second edit replaces the first.
export async function proposeSolutionEdit({ id, userId, input, imageInput }) {
  const proposal = await publishedSolution(id)
  if (String(proposal.author) !== String(userId)) throw new SolutionEditError('Solo la persona autora puede editar esta solución.', 403)
  const body = checkedBody(input)
  const current = publishedImages(proposal)
  const draft = pendingImages(proposal)
  const images = imageInput === undefined ? draft : await checkedSolutionImages(imageInput, { userId, existing: [...current, ...draft] })
  if (body === publishedText(proposal) && sameImages(images, current)) throw new SolutionEditError('Tu edición es igual a la versión publicada.')
  const createdAt = new Date(Math.max(Date.now(), (proposal.pendingEdit?.createdAt?.getTime() ?? 0) + 1))
  const pendingEdit = { body, images, baseBody: publishedText(proposal), createdAt, conflict: false }
  const result = await SolutionProposal.updateOne(
    { _id: proposal._id, status: 'approved', updatedAt: proposal.updatedAt },
    { $set: { pendingEdit }, $unset: { editRejection: 1 } }, { runValidators: true },
  )
  if (!result.matchedCount) throw new SolutionEditError('Alguien más cambió esta solución mientras editabas. Recarga la página y vuelve a intentarlo.', 409)
  return { id: String(proposal._id), editStatus: 'pending', createdAt: pendingEdit.createdAt, replaced: Boolean(proposal.pendingEdit?.body) }
}

// --- deleting a published solution ---------------------------------------------

export const deletePublishedSolution = (options) => decision({ ...options, apply: true }, deletePublished)

async function deletePublished({ id, actor, reason }) {
  const proposal = await publishedSolution(id)
  const own = String(proposal.author) === String(actor._id)
  if (!own && !can(actor, 'solutions:delete-any')) throw new SolutionEditError('No tienes permiso para hacer esto.', 403)
  const text = typeof reason === 'string' ? reason.trim() : ''
  if (!own && text.length < 5) throw new SolutionEditError('Escribe el motivo (mínimo 5 caracteres). La persona autora lo leerá.')
  if (text.length > SOLUTION_REASON_MAX) throw new SolutionEditError(`El motivo no puede pasar de ${SOLUTION_REASON_MAX} caracteres.`)
  const result = await SolutionProposal.updateOne({ _id: proposal._id, status: 'approved' }, {
    $set: { status: 'deleted', deletedBy: actor._id, deletedAt: new Date(), ...(text ? { deleteReason: text } : {}) },
    $unset: { pendingEdit: 1 },
  }, { runValidators: true })
  if (!result.matchedCount) throw new SolutionEditError('Esa solución ya no está publicada. Recarga la página.', 404)
  await refreshPoints(proposal.author)
  if (!own) {
    const problem = await Problem.findById(proposal.problem).select('codigo titulo').lean()
    const author = await User.findById(proposal.author).select('username').lean()
    const label = problemLabel(problem)
    await notifyAuthor(proposal.author, 'solution-deleted', proposal.problem,
      `El equipo de TeacherPeri eliminó tu solución de ${label}: ${text}`, { link: problem ? problemLink(problem) : null })
    await recordReview({
      targetType: 'problem', target: proposal.problem, targetLabel: label, reviewer: actor, action: 'deleted',
      summary: `la solución publicada de @${author?.username ?? 'cuenta eliminada'} para ${label}.`, note: text,
    })
  }
  return { id: String(proposal._id), status: 'deleted' }
}
