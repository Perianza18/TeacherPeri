// ---------------------------------------------------------------------------
// Review of proposed solutions («Proponer una solución», SolutionProposal).
// Same shape as service.js: each action takes { apply } and returns the
// `changes` it makes; with apply=false nothing is written.
//
// Approving publishes the solution on the problem page with credit to its
// author, tells them, records it in «Cambios de editores» and refreshes their
// points and badges (an accepted solution is worth points, lib/levels.js).
// ---------------------------------------------------------------------------

import mongoose from 'mongoose'
import Problem from '../../models/Problem.js'
import SolutionProposal, { SOLUTION_PROPOSAL_MIN, SOLUTION_REASON_MAX } from '../../models/SolutionProposal.js'
import User from '../../models/User.js'
import { recordReview } from '../activity.js'
import { ReviewError, assertReviewer, decision, messageForAuthor, notifyAuthor, refreshPoints } from './service.js'
import { hasErrors, SOLUTION_MAX, solutionFindings } from './checks.js'

const isId = (value) => typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
const problemLabel = (problem) => `${problem?.codigo ?? 'Problema'} «${problem?.titulo ?? ''}»`
const problemLink = (problem) => `/entrenamiento/problemas/${problem._id}`

async function findPending(ref) {
  const proposal = isId(ref) ? await SolutionProposal.findOne({ _id: ref, status: 'pending' }) : null
  if (!proposal) throw new ReviewError(`No pending solution matches «${ref}».`)
  return proposal
}

// Pending proposals for Revisión, oldest first, with the problem to compare.
export async function listPendingSolutions() {
  const rows = await SolutionProposal.find({ status: 'pending' }).sort({ createdAt: 1 }).limit(500)
    .populate('author', 'username').populate('problem', 'codigo titulo enunciado solution').lean()
  return rows.map((row) => ({
    id: String(row._id),
    author: row.author?.username ?? null,
    createdAt: row.createdAt,
    body: row.body,
    findings: solutionFindings(row.body),
    problem: row.problem ? {
      id: String(row.problem._id),
      codigo: row.problem.codigo,
      titulo: row.problem.titulo,
      enunciado: row.problem.enunciado,
      hasSolution: Boolean(row.problem.solution),
    } : null,
  }))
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

async function approve({ ref, reviewer, input, message, apply = false }) {
  assertReviewer(reviewer, 'solutions:review')
  const proposal = await findPending(ref)
  const problem = await Problem.findById(proposal.problem).select('codigo titulo deletedAt').lean()
  if (!problem || problem.deletedAt) throw new ReviewError('The problem was deleted; nothing to approve.')
  const body = input === undefined ? proposal.body : solutionText(input)
  const note = messageForAuthor(message ?? '')
  const findings = solutionFindings(body)
  if (hasErrors(findings)) throw new ReviewError('Fix the errors before approving.', findings)
  const author = await User.findById(proposal.author).select('username').lean()
  const changes = [`publish the solution of @${author?.username ?? 'cuenta eliminada'} on ${problemLabel(problem)} and notify them`]
  if (body !== proposal.body) changes.push('use the reviewed text instead of the submitted one (the original stays stored)')
  if (apply) {
    await saveDecision(proposal, reviewer, {
      status: 'approved', authorMessage: note, ...(body !== proposal.body ? { reviewedBody: body } : {}),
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

async function reject({ ref, reviewer, reason, message, apply = false }) {
  assertReviewer(reviewer, 'solutions:review')
  const text = typeof reason === 'string' ? reason.trim() : ''
  if (text.length < 5) throw new ReviewError('A rejection needs a reason (at least 5 characters). The author will read it.')
  if (text.length > SOLUTION_REASON_MAX) throw new ReviewError(`The reason cannot exceed ${SOLUTION_REASON_MAX} characters.`)
  const proposal = await findPending(ref)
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
