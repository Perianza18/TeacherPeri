// ---------------------------------------------------------------------------
// Review of community submissions, exam folders, flags and deleted problems.
//
// Every action takes { apply } and returns a plan: `changes` (plain lines saying
// what happens) and `findings` (the automatic checks). With apply=false
// NOTHING is written, which is what `--dry-run` prints. The same functions can
// later run automatically right after an upload.
//
// The reviewer is a User document and must have the matching permission
// (server/src/lib/permissions.js): an author who is not an admin can never
// approve anything, including their own problem.
// ---------------------------------------------------------------------------

import mongoose from 'mongoose'
import Category from '../../models/Category.js'
import Flag from '../../models/Flag.js'
import Notification from '../../models/Notification.js'
import Problem from '../../models/Problem.js'
import Theory from '../../models/Theory.js'
import Topic from '../../models/Topic.js'
import ProblemSubmission, { REJECTION_REASON_MAX } from '../../models/ProblemSubmission.js'
import User from '../../models/User.js'
import { DIFFICULTY_LEVELS, normalizeSlug } from '../../models/content.js'
import { can, roleOf } from '../permissions.js'
import { recordReview } from '../activity.js'
import { awardBadges } from '../badges.js'
import { folderPath, parseFolderName } from '../examFolders.js'
import { parseProposal, derivedProblemFields, proposalFromProblem, proposalImages, submissionImages, vocabulary } from '../submissions.js'
import { personView, PERSON_FIELDS } from '../personView.js'
import { imageUrl } from '../images.js'
import { examFolderMap, examFoldersOfProblem, folderAndDescendants, syncFolderExams, syncProblemExams } from '../examSync.js'
import { applyProblemUpdates, folderLabel, problemUpdatesFor, siblingNamed as folderNamed, updateLines, withFolders } from '../folderMoves.js'
import { hasErrors, runSubmissionChecks } from './checks.js'
import { existingTopicNamed, parseTopicName, rootOf } from '../topics.js'

export class ReviewError extends Error {
  constructor(message, findings = []) {
    super(message)
    this.code = 'REVIEW_ERROR'
    this.findings = findings
  }
}

const isId = (value) => typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
// A credit written by the approval itself (current and earlier wording).
const AUTO_CREDIT = /(Propuesto por @\S+\.|en la comunidad de TeacherPeri\.)$/

export function assertReviewer(reviewer, permission) {
  if (!reviewer) throw new ReviewError('A reviewer account is required (--as <admin email or username>).')
  if (!can(reviewer, permission)) throw new ReviewError(`${reviewer.username} (${roleOf(reviewer)}) does not have permission ${permission}.`)
}

export async function findReviewer(value) {
  if (!value) return null
  const matches = await User.find({ $or: [{ email: String(value).toLowerCase() }, { username: value }] }).select('username email role').lean()
  if (matches.length !== 1) throw new ReviewError('The --as value must match exactly one account.')
  return matches[0]
}

async function reviewContext(exceptProblemId = null) {
  const [{ topics, tags }, folders, problems] = await Promise.all([
    vocabulary({ includePending: true }),
    Category.find({ kind: 'exam' }).lean(),
    Problem.find({ deletedAt: null, ...(exceptProblemId ? { _id: { $ne: exceptProblemId } } : {}) }).select('codigo enunciado').lean(),
  ])
  return { topics, tags, folders, foldersById: new Map(folders.map((f) => [String(f._id), f])), problems }
}

const label = (map, ids, field) => ids.map((id) => map.get(String(id))?.[field] ?? `?${id}`)

// Accepts a submission id, a problem id or a problem code (U-00001).
async function findSubmission(ref, { pendingOnly = true } = {}) {
  let submission = null
  if (isId(ref)) submission = await ProblemSubmission.findOne({ _id: ref, ...(pendingOnly ? { status: 'pending' } : {}) })
  if (!submission) {
    const problem = isId(ref) ? await Problem.findById(ref).select('_id').lean() : await Problem.findOne({ codigo: String(ref).toUpperCase() }).select('_id').lean()
    if (problem) submission = await ProblemSubmission.findOne({ problem: problem._id, ...(pendingOnly ? { status: 'pending' } : {}) }).sort({ createdAt: -1 })
  }
  if (!submission) throw new ReviewError(`No ${pendingOnly ? 'pending ' : ''}submission matches «${ref}».`)
  return submission
}

function describeProposal(proposal, ctx) {
  return {
    enunciado: proposal.enunciado,
    solution: proposal.solution || '',
    topics: label(ctx.topics, proposal.topics || [], 'name'),
    tags: label(ctx.tags, proposal.tags || [], 'label'),
    isExam: Boolean(proposal.isExam),
    examFolder: proposal.examFolder ? folderPath(proposal.examFolder, ctx.foldersById).join(' › ') : null,
    examFolderStatus: proposal.examFolder ? ctx.foldersById.get(String(proposal.examFolder))?.reviewStatus ?? 'missing' : null,
    problemNumber: proposal.problemNumber ?? null,
    images: proposalImages(proposal.images).map((entry) => ({ ...entry, url: imageUrl(entry.image) })),
  }
}

export async function listPending() {
  const [submissions, folders, openFlags, pendingTopics] = await Promise.all([
    ProblemSubmission.find({ status: 'pending' }).sort({ createdAt: 1 }).populate('author', PERSON_FIELDS).populate('problem', 'codigo publicationStatus').lean(),
    Category.find({ kind: 'exam', reviewStatus: 'pending' }).sort({ createdAt: 1 }).populate('createdBy', 'username').lean(),
    Flag.countDocuments({ status: 'open' }),
    Topic.find({ reviewStatus: 'pending' }).sort({ createdAt: 1 }).populate('createdBy', 'username').lean(),
  ])
  const ctx = await reviewContext()
  const usage = await ProblemSubmission.aggregate([{ $match: { status: 'pending', 'proposed.examFolder': { $ne: null } } }, { $group: { _id: '$proposed.examFolder', count: { $sum: 1 } } }])
  const usageById = new Map(usage.map((u) => [String(u._id), u.count]))
  return {
    submissions: submissions.map((submission) => {
      const findings = runSubmissionChecks(submission.proposed, { ...ctx, problems: ctx.problems.filter((p) => String(p._id) !== String(submission.problem?._id)) })
      return {
        id: String(submission._id),
        codigo: submission.problem?.codigo,
        kind: submission.kind,
        proposer: submission.author ? personView(submission.author) : null,
        author: submission.author?.username ?? null,
        createdAt: submission.createdAt,
        ...describeProposal(submission.proposed, ctx),
        findings,
      }
    }),
    folders: folders.map((folder) => ({ id: String(folder._id), path: folderPath(folder._id, ctx.foldersById).join(' › '), createdBy: folder.createdBy?.username ?? null, createdAt: folder.createdAt, pendingSubmissions: usageById.get(String(folder._id)) || 0 })),
    topics: await Promise.all(pendingTopics.map(async (topic) => ({
      id: String(topic._id),
      name: topic.name,
      area: rootOf(topic._id, ctx.topics)?.name ?? null,
      createdBy: topic.createdBy?.username ?? null,
      createdAt: topic.createdAt,
      pendingSubmissions: await ProblemSubmission.countDocuments({ status: 'pending', 'proposed.topics': topic._id }),
    }))),
    openFlags,
  }
}

export async function showSubmission(ref) {
  const submission = await findSubmission(ref, { pendingOnly: false })
  const problem = await Problem.findById(submission.problem).lean()
  const author = await User.findById(submission.author).select('username').lean()
  const ctx = await reviewContext(problem?._id)
  const proposed = describeProposal(submission.proposed, ctx)
  const live = problem?.publicationStatus === 'published' ? describeProposal(proposalFromProblem(problem, ctx.foldersById), ctx) : null
  const compared = live && !submission.proposed.includesSolutionImages
    ? { ...live, images: live.images.filter((entry) => entry.placement === 'statement') }
    : live
  const changedFields = compared ? Object.keys(proposed).filter((key) => JSON.stringify(proposed[key]) !== JSON.stringify(compared[key])) : []
  return {
    id: String(submission._id),
    status: submission.status,
    reason: submission.reason,
    kind: submission.kind,
    codigo: problem?.codigo,
    problemId: problem ? String(problem._id) : null,
    author: author?.username ?? null,
    createdAt: submission.createdAt,
    proposed,
    // The same proposal with ids, for the review screen's pickers.
    originalStatement: submission.originalStatement ?? proposed.enunciado,
    originalSolution: submission.originalSolution ?? proposed.solution,
    authorMessage: submission.authorMessage || '',
    updatedAt: submission.updatedAt,
    proposedIds: {
      topics: (submission.proposed.topics || []).map(String),
      tags: (submission.proposed.tags || []).map(String),
      title: submission.proposed.title || '',
      isExam: Boolean(submission.proposed.isExam),
      examFolder: submission.proposed.examFolder ? String(submission.proposed.examFolder) : null,
      problemNumber: submission.proposed.problemNumber ?? null,
    },
    titulo: problem?.titulo ?? null,
    live,
    changedFields,
    findings: runSubmissionChecks(submission.proposed, ctx),
  }
}

// --- fixes the reviewer can apply before approving -------------------------

function resolveTerms(values, map, fields) {
  return values.map((value) => {
    const wanted = normalizeSlug(value)
    const match = [...map.values()].find((doc) => String(doc._id) === value || fields.some((field) => normalizeSlug(doc[field] || '') === wanted))
    if (!match) throw new ReviewError(`«${value}» is not an existing ${fields.includes('label') ? 'tag' : 'topic'}.`)
    return String(match._id)
  })
}

function resolveFolder(value, ctx) {
  if (isId(value) && ctx.foldersById.has(String(value))) return String(value)
  const wanted = String(value).split(/›|>|\//).map((part) => normalizeSlug(part)).filter(Boolean)
  const match = ctx.folders.find((folder) => {
    const path = folderPath(folder._id, ctx.foldersById).map((name) => normalizeSlug(name))
    const tail = path.slice(-wanted.length)
    return folder.reviewStatus !== 'rejected' && tail.length === wanted.length && tail.every((part, i) => part === wanted[i])
  })
  if (!match) throw new ReviewError(`No exam folder matches «${value}».`)
  return String(match._id)
}

export function applyFixes(proposal, fixes, ctx) {
  const next = { ...proposal, topics: (proposal.topics || []).map(String), tags: (proposal.tags || []).map(String), examFolder: proposal.examFolder ? String(proposal.examFolder) : null }
  if (fixes.topics) next.topics = resolveTerms(fixes.topics, ctx.topics, ['name', 'slug'])
  if (fixes.tags) next.tags = resolveTerms(fixes.tags, ctx.tags, ['label', 'slug', 'name'])
  if (fixes.notExam) Object.assign(next, { isExam: false, examFolder: null, problemNumber: null })
  if (fixes.folder) Object.assign(next, { isExam: true, examFolder: resolveFolder(fixes.folder, ctx) })
  if (fixes.number !== undefined) next.problemNumber = fixes.number
  if (fixes.title !== undefined) next.title = fixes.title
  if (!next.isExam) delete next.title
  if (fixes.statement !== undefined) next.enunciado = fixes.statement
  return next
}

function pendingAncestors(folderId, ctx) {
  const chain = []
  let cursor = folderId ? ctx.foldersById.get(String(folderId)) : null
  const seen = new Set()
  while (cursor && !seen.has(String(cursor._id))) {
    seen.add(String(cursor._id))
    if (cursor.reviewStatus === 'pending') chain.unshift(cursor)
    cursor = cursor.parent ? ctx.foldersById.get(String(cursor.parent)) : null
  }
  return chain
}

export async function notifyAuthor(user, type, problem, message, { note = '', link } = {}) {
  await Notification.create({ user, type, problem, link, message: message + (note ? `\n${note}` : '') })
}

// An accepted problem or an applied suggestion is worth points (lib/levels.js):
// recount them now so the author's frame changes right away.
export async function refreshPoints(userId) {
  const user = userId ? await User.findById(userId).select('role').lean() : null
  if (user) await awardBadges(user)
}

// --- approve / reject ---------------------------------------------------------

function checkVersion(submission, updatedAt) {
  if (updatedAt && new Date(updatedAt).getTime() !== submission.updatedAt.getTime()) {
    throw new ReviewError('El envío cambió. Vuelve a abrirlo para ver la versión más reciente.')
  }
}

function reviewProposal(input, submission, fixes, ctx) {
  if (!input) return applyFixes(submission.proposed.toObject(), fixes, ctx)
  const parsed = parseProposal({ ...input, includesSolutionImages: submission.proposed.includesSolutionImages })
  if (parsed.error) throw new ReviewError(parsed.error)
  const existing = proposalImages(submission.proposed.images)
  const keep = new Set(parsed.proposal.images.map((entry) => entry.image))
  if (parsed.proposal.images.some((entry) => !existing.some((old) => old.image === entry.image))) {
    throw new ReviewError('Solo puedes conservar o quitar imágenes de este envío.')
  }
  return { ...parsed.proposal, images: existing.filter((entry) => keep.has(entry.image)) }
}

export function messageForAuthor(message) {
  if (typeof message !== 'string' || message.trim().length > 500) throw new ReviewError('El mensaje debe tener hasta 500 caracteres.')
  return message.trim()
}

export async function saveReview({ ref, reviewer, input, message, updatedAt }) {
  assertReviewer(reviewer, 'submissions:review')
  const submission = await findSubmission(ref)
  checkVersion(submission, updatedAt)
  const ctx = await reviewContext(submission.problem)
  const proposed = reviewProposal(input, submission, {}, ctx)
  const checks = runSubmissionChecks(proposed, ctx)
  if (hasErrors(checks)) throw new ReviewError('Revisa los campos señalados.', checks)
  submission.set({ proposed, checks, authorMessage: messageForAuthor(message ?? submission.authorMessage ?? '') })
  await submission.save()
  return { updatedAt: submission.updatedAt, checks }
}

// Atlas can commit publication, review history and notification together.
// Standalone development databases use the submission's optimistic version.
mongoose.set('transactionAsyncLocalStorage', true)
export function decision(options, action) {
  const topology = mongoose.connection.client?.topology?.description.type
  if (options.apply && ['ReplicaSetWithPrimary', 'Sharded'].includes(topology)) {
    return mongoose.connection.transaction(() => action(options))
  }
  return action(options)
}

export const approveSubmission = (options) => decision(options, approve)
export const rejectSubmission = (options) => decision(options, reject)

async function approve({ ref, reviewer, fixes = {}, input, message, updatedAt, apply = false }) {
  assertReviewer(reviewer, 'submissions:review')
  const submission = await findSubmission(ref)
  const problem = await Problem.findById(submission.problem)
  if (!problem || problem.deletedAt) throw new ReviewError('The problem was deleted; nothing to approve.')
  const ctx = await reviewContext(problem._id)
  checkVersion(submission, updatedAt)
  const note = messageForAuthor(message ?? submission.authorMessage ?? '')
  const proposal = reviewProposal(input, submission, fixes, ctx)
  if (fixes.difficulty && !DIFFICULTY_LEVELS.includes(fixes.difficulty)) throw new ReviewError(`--difficulty must be one of ${DIFFICULTY_LEVELS.join(', ')}.`)

  // A pending folder is approved together with the problem (listed in
  // `changes`), so its «still in review» note does not apply here.
  const findings = runSubmissionChecks(proposal, ctx).filter((finding) => !['exam-folder-pending', 'topic-pending'].includes(finding.code))
  // A proposed tema is decided on its own (Revisión › Temas), never published
  // by accident together with the problem.
  for (const id of proposal.topics) {
    const topic = ctx.topics.get(String(id))
    if (topic?.reviewStatus === 'pending') findings.push({ level: 'error', code: 'topic-pending', message: `El tema «${topic.name}» sigue en revisión: apruébalo, únelo con otro o quítalo antes de aprobar el problema.` })
  }
  if (!proposal.topics.length) findings.push({ level: 'error', code: 'no-topic', message: 'Add at least one área (--topics) before approving.' })
  if (hasErrors(findings)) throw new ReviewError('Fix the errors before approving.', findings)

  const author = await User.findById(submission.author).select('username').lean()
  const derived = derivedProblemFields(proposal, { folders: ctx.foldersById, topics: ctx.topics, current: problem.toObject() })
  const path = proposal.isExam ? folderPath(proposal.examFolder, ctx.foldersById).slice(1).join(' › ') : ''
  // The automatic credit («Propuesto por @usuario», after the exam path) follows
  // the folder; a credit an admin wrote by hand stays.
  const autoCredit = `${path ? `${path}. ` : ''}Propuesto por @${author?.username ?? 'comunidad'}.`
  const keepCredit = problem.sourceAttribution && !AUTO_CREDIT.test(problem.sourceAttribution)
  const update = {
    ...(submission.kind === 'create' ? { author: submission.author } : {}),
    enunciado: proposal.enunciado,
    // Legacy proposals predating solution editing retain the published solution.
    ...(input || submission.originalSolution !== undefined || proposal.solution ? { solution: proposal.solution || undefined } : {}),
    topics: proposal.topics,
    tags: proposal.tags,
    images: submissionImages(proposal, problem.images),
    ...derived,
    ...(fixes.difficulty ? { difficulty: fixes.difficulty } : {}),
    sourceAttribution: fixes.attribution || (keepCredit ? problem.sourceAttribution : autoCredit),
    publicationStatus: 'published',
    approvedAt: problem.approvedAt || new Date(),
  }
  const folders = pendingAncestors(proposal.examFolder, ctx)
  const before = problem.toObject()
  const examFolderIds = [...examFoldersOfProblem(before, ctx.foldersById), ...(proposal.isExam && proposal.examFolder ? [String(proposal.examFolder)] : [])]
  const changes = [
    ...folders.map((folder) => `approve exam folder «${folderPath(folder._id, ctx.foldersById).join(' › ')}»`),
    `${submission.kind === 'edit' ? 'apply the change to' : 'publish'} ${problem.codigo} «${update.titulo}»`,
    ...Object.entries(fixes).filter(([, value]) => value !== undefined && value !== false).map(([key, value]) => `reviewer fix ${key}: ${Array.isArray(value) ? value.join(', ') : value}`),
    ...[...new Set(examFolderIds)].map((id) => `update the Exámenes card of «${folderPath(id, ctx.foldersById).join(' › ')}»`),
    `mark submission ${submission._id} approved and notify ${author?.username ?? 'the author'}`,
  ]
  if (apply) {
    const now = new Date()
    problem.set(update)
    await problem.validate()
    submission.set({ status: 'approved', proposed: proposal, authorMessage: note, reviewedBy: reviewer._id, reviewedAt: now, checks: findings })
    await submission.save()
    for (const folder of folders) await Category.updateOne({ _id: folder._id, reviewStatus: 'pending' }, { reviewStatus: 'approved', reviewedBy: reviewer._id, reviewedAt: now })
    await problem.save()
    await syncProblemExams(before, problem)
    await notifyAuthor(submission.author, 'submission-approved', problem._id, submission.kind === 'edit' ? `Tus cambios a ${problem.codigo} ya están publicados.` : `Tu problema ${problem.codigo} fue aprobado y ya está publicado.`, { note })
    await refreshPoints(submission.author)
    const folderNote = folders.length ? ` También aprobó la carpeta «${folderPath(proposal.examFolder, ctx.foldersById).join(' › ')}».` : ''
    await recordReview({
      targetType: 'problem', target: problem._id, targetLabel: `${problem.codigo} «${problem.titulo}»`, reviewer, action: 'approved',
      summary: `${submission.kind === 'edit' ? 'los cambios propuestos a' : 'el problema nuevo'} ${problem.codigo} «${problem.titulo}» de @${author?.username ?? 'comunidad'}.${folderNote}`,
    })
  }
  return { mode: apply ? 'applied' : 'dry-run', codigo: problem.codigo, problemId: String(problem._id), changes, findings }
}

async function reject({ ref, reviewer, reason, message, updatedAt, apply = false }) {
  assertReviewer(reviewer, 'submissions:review')
  const text = typeof reason === 'string' ? reason.trim() : ''
  if (text.length < 5) throw new ReviewError('A rejection needs a reason (--reason "…", at least 5 characters). The author will read it.')
  if (text.length > REJECTION_REASON_MAX) throw new ReviewError(`The reason cannot exceed ${REJECTION_REASON_MAX} characters.`)
  const submission = await findSubmission(ref)
  checkVersion(submission, updatedAt)
  const note = messageForAuthor(message ?? submission.authorMessage ?? '')
  const problem = await Problem.findById(submission.problem).select('codigo titulo publicationStatus').lean()
  const changes = [
    `reject submission ${submission._id} (${problem?.codigo}) with reason: ${text}`,
    problem?.publicationStatus === 'published' ? 'the published version stays as it is' : 'the problem stays unpublished; the author can edit and resend it',
  ]
  if (apply) {
    submission.set({ status: 'rejected', reason: text, authorMessage: note, reviewedBy: reviewer._id, reviewedAt: new Date() })
    await submission.save()
    await notifyAuthor(submission.author, 'submission-rejected', problem._id, `${submission.kind === 'edit' ? `Tus cambios a ${problem.codigo}` : `Tu problema ${problem.codigo}`} no se aprobaron: ${text}`, { note })
    await recordReview({
      targetType: 'problem', target: submission.problem, targetLabel: `${problem?.codigo ?? 'Problema'} «${problem?.titulo ?? ''}»`, reviewer, action: 'rejected',
      summary: `${submission.kind === 'edit' ? 'los cambios propuestos a' : 'el problema nuevo'} ${problem?.codigo ?? ''}.`, note: text,
    })
  }
  return { mode: apply ? 'applied' : 'dry-run', codigo: problem?.codigo, changes }
}

// --- exam folders ---------------------------------------------------------------

async function findFolder(ref) {
  const ctx = await reviewContext()
  const id = resolveFolder(ref, { ...ctx, folders: ctx.folders.filter((folder) => folder.reviewStatus !== 'rejected') })
  return { folder: ctx.foldersById.get(id), ctx }
}

export async function approveFolder({ ref, reviewer, apply = false }) {
  assertReviewer(reviewer, 'folders:review')
  const { folder, ctx } = await findFolder(ref)
  const chain = pendingAncestors(folder._id, ctx)
  if (!chain.length) throw new ReviewError(`«${folderPath(folder._id, ctx.foldersById).join(' › ')}» is not pending.`)
  const changes = chain.map((f) => `approve exam folder «${folderPath(f._id, ctx.foldersById).join(' › ')}»`)
  if (apply) {
    const now = new Date()
    for (const f of chain) await Category.updateOne({ _id: f._id, reviewStatus: 'pending' }, { reviewStatus: 'approved', reviewedBy: reviewer._id, reviewedAt: now })
    const path = folderPath(folder._id, ctx.foldersById).join(' › ')
    await recordReview({ targetType: 'folder', target: folder._id, targetLabel: `«${path}»`, reviewer, action: 'approved', summary: `la carpeta de examen «${path}».` })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

export async function rejectFolder({ ref, reviewer, reason, apply = false }) {
  assertReviewer(reviewer, 'folders:review')
  const text = typeof reason === 'string' ? reason.trim() : ''
  if (text.length < 5) throw new ReviewError('A rejection needs a reason (--reason "…").')
  const { folder, ctx } = await findFolder(ref)
  if (folder.reviewStatus !== 'pending') throw new ReviewError('Only pending folders can be rejected.')
  const [children, inUse, problems] = await Promise.all([
    Category.countDocuments({ parent: folder._id, reviewStatus: { $ne: 'rejected' } }),
    ProblemSubmission.countDocuments({ status: 'pending', 'proposed.examFolder': folder._id }),
    Problem.countDocuments({ categories: folder._id, deletedAt: null }),
  ])
  if (children || inUse || problems) throw new ReviewError(`The folder still has ${children} subfolder(s), ${inUse} pending submission(s) and ${problems} problem(s). Move them first (approve --folder or reject the submissions).`)
  const changes = [`reject exam folder «${folderPath(folder._id, ctx.foldersById).join(' › ')}» with reason: ${text}`]
  if (apply) {
    await Category.updateOne({ _id: folder._id, reviewStatus: 'pending' }, { reviewStatus: 'rejected', reviewReason: text, reviewedBy: reviewer._id, reviewedAt: new Date() })
    const path = folderPath(folder._id, ctx.foldersById).join(' › ')
    await recordReview({ targetType: 'folder', target: folder._id, targetLabel: `«${path}»`, reviewer, action: 'rejected', summary: `la carpeta de examen «${path}».`, note: text })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

// Works on pending and approved folders (Revisión and Panel › Edición). The
// automatic credit of the problems inside it and below it («USAMO › USAMO
// 2021. Propuesto por @ana.») takes the new name too (lib/folderMoves.js).
export const renameFolder = (options) => decision(options, rename)

async function rename({ ref, name, reviewer, apply = false }) {
  assertReviewer(reviewer, 'folders:review')
  const parsed = parseFolderName(name)
  if (parsed.error) throw new ReviewError(parsed.error)
  const { folder, ctx } = await findFolder(ref)
  if (parsed.name === folder.name) throw new ReviewError('Escribe un nombre distinto al actual.')
  if (folderNamed(parsed.name, folder.parent, ctx.foldersById, [folder._id])) throw new ReviewError('Ya existe una carpeta con ese nombre en este lugar.')
  const before = folderPath(folder._id, ctx.foldersById).join(' › ')
  const inside = folderAndDescendants(folder._id, ctx.foldersById)
  const after = withFolders(ctx.foldersById, { [folder._id]: { name: parsed.name } })
  const updates = await problemUpdatesFor(inside, ctx.foldersById, after)
  const changes = [
    `Renombrar «${before}» a «${parsed.name}».`,
    ...updateLines(updates),
    `Las tarjetas de Exámenes de ${folderLabel(folder._id, after)}${inside.length > 1 ? ' y sus subcarpetas' : ''} toman el nombre nuevo.`,
  ]
  if (apply) {
    const doc = await Category.findById(folder._id)
    doc.name = parsed.name
    await doc.save()
    await applyProblemUpdates(updates)
    const map = await examFolderMap()
    await syncFolderExams(folderAndDescendants(folder._id, map), { foldersById: map })
    await recordReview({ targetType: 'folder', target: folder._id, targetLabel: `«${before}»`, reviewer, action: 'renamed', summary: `la carpeta de examen «${before}» a «${parsed.name}».` })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

// --- proposed temas ---------------------------------------------------------------

async function findPendingTopic(ref) {
  const topic = isId(String(ref)) ? await Topic.findById(ref).lean() : null
  if (!topic) throw new ReviewError(`No topic matches «${ref}».`)
  if (topic.reviewStatus !== 'pending') throw new ReviewError('That topic is not pending.')
  const parent = topic.parent ? await Topic.findById(topic.parent).select('name').lean() : null
  return { topic, label: parent ? `${parent.name} › ${topic.name}` : topic.name }
}

async function siblingNamed(name, topic) {
  const siblings = await Topic.find({ _id: { $ne: topic._id }, parent: topic.parent, reviewStatus: { $ne: 'rejected' } }).lean()
  return existingTopicNamed(name, topic.parent, siblings)
}

// Takes the topic out of every pending proposal and draft problem;
// `replacement` puts another one in its place.
async function replaceTopicEverywhere(topicId, replacement = null) {
  for (const [model, field, filter] of [
    [ProblemSubmission, 'proposed.topics', { status: 'pending' }],
    [Problem, 'topics', { publicationStatus: { $ne: 'published' } }],
  ]) {
    const where = { ...filter, [field]: topicId }
    if (replacement) await model.updateMany(where, { $addToSet: { [field]: replacement } })
    await model.updateMany({ ...filter, [field]: topicId }, { $pull: { [field]: topicId } })
  }
}

export async function approveTopic({ ref, reviewer, apply = false }) {
  assertReviewer(reviewer, 'topics:review')
  const { topic, label: path } = await findPendingTopic(ref)
  const twin = await siblingNamed(topic.name, topic)
  if (twin) throw new ReviewError(`Ya existe «${twin.name}» en esa área: únelo con ese tema en lugar de aprobarlo.`)
  const changes = [`approve topic «${path}»`]
  if (apply) {
    await Topic.updateOne({ _id: topic._id, reviewStatus: 'pending' }, { reviewStatus: 'approved', reviewedBy: reviewer._id, reviewedAt: new Date() })
    await recordReview({ targetType: 'topic', target: topic._id, targetLabel: `«${path}»`, reviewer, action: 'approved', summary: `el tema «${path}».` })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

export async function rejectTopic({ ref, reviewer, reason, apply = false }) {
  assertReviewer(reviewer, 'topics:review')
  const text = typeof reason === 'string' ? reason.trim() : ''
  if (text.length < 5) throw new ReviewError('A rejection needs a reason (--reason "…").')
  const { topic, label: path } = await findPendingTopic(ref)
  const changes = [`reject topic «${path}» with reason: ${text}`, 'remove it from the pending problems that use it']
  if (apply) {
    await Topic.updateOne({ _id: topic._id, reviewStatus: 'pending' }, { reviewStatus: 'rejected', reviewReason: text, reviewedBy: reviewer._id, reviewedAt: new Date() })
    await replaceTopicEverywhere(topic._id)
    await recordReview({ targetType: 'topic', target: topic._id, targetLabel: `«${path}»`, reviewer, action: 'rejected', summary: `el tema «${path}».`, note: text })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

export async function renameTopic({ ref, name, reviewer, apply = false }) {
  assertReviewer(reviewer, 'topics:review')
  const parsed = parseTopicName(name)
  if (parsed.error) throw new ReviewError(parsed.error)
  const { topic, label: before } = await findPendingTopic(ref)
  const twin = await siblingNamed(parsed.name, topic)
  if (twin) throw new ReviewError(`Ya existe «${twin.name}» en esa área: únelo con ese tema.`)
  const changes = [`rename topic «${before}» to «${parsed.name}» (it stays pending)`]
  if (apply) {
    await Topic.updateOne({ _id: topic._id, reviewStatus: 'pending' }, { name: parsed.name, $addToSet: { aliases: topic.name } })
    await recordReview({ targetType: 'topic', target: topic._id, targetLabel: `«${before}»`, reviewer, action: 'renamed', summary: `el tema «${before}» a «${parsed.name}».` })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

// The proposed name was another way to say an existing tema («Palomar» →
// «Principio de casillas»): problems take the existing one and the proposed
// name becomes one of its other names, so the search finds it next time.
export async function mergeTopic({ ref, into, reviewer, apply = false }) {
  assertReviewer(reviewer, 'topics:review')
  const { topic, label: path } = await findPendingTopic(ref)
  const target = isId(String(into)) ? await Topic.findOne({ _id: into, reviewStatus: { $nin: ['pending', 'rejected'] } }).lean() : null
  if (!target || String(target._id) === String(topic._id)) throw new ReviewError('Elige un tema aprobado para unirlo.')
  const targetParent = target.parent ? await Topic.findById(target.parent).select('name').lean() : null
  const targetLabel = targetParent ? `${targetParent.name} › ${target.name}` : target.name
  const changes = [`merge topic «${path}» into «${targetLabel}»`, `«${topic.name}» becomes another name of «${target.name}»`, 'pending problems that used it take the existing topic']
  if (apply) {
    await Topic.updateOne({ _id: target._id }, { $addToSet: { aliases: topic.name } })
    await replaceTopicEverywhere(topic._id, target._id)
    await Topic.updateOne({ _id: topic._id, reviewStatus: 'pending' }, { reviewStatus: 'rejected', reviewReason: `Unido con «${targetLabel}».`, reviewedBy: reviewer._id, reviewedAt: new Date() })
    await recordReview({ targetType: 'topic', target: topic._id, targetLabel: `«${path}»`, reviewer, action: 'merged', summary: `el tema «${path}» con «${targetLabel}».` })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

// --- flags ------------------------------------------------------------------------

export async function listFlags(status = 'open') {
  const flags = await Flag.find({ status }).sort({ createdAt: status === 'open' ? 1 : -1 }).limit(500).populate('reporter', 'username').populate('handledBy', 'username').lean()
  const problemIds = flags.filter((f) => f.targetType === 'problem').map((f) => f.target)
  const theoryIds = flags.filter((f) => f.targetType === 'theory').map((f) => f.target)
  const [problems, lessons] = await Promise.all([
    Problem.find({ _id: { $in: problemIds } }).select('codigo titulo').lean(),
    Theory.find({ _id: { $in: theoryIds } }).select('title').lean(),
  ])
  const names = new Map([...problems.map((p) => [String(p._id), `${p.codigo} «${p.titulo}»`]), ...lessons.map((t) => [String(t._id), `«${t.title}»`])])
  return flags.map((flag) => ({ id: String(flag._id), targetType: flag.targetType, target: String(flag.target), targetName: names.get(String(flag.target)) ?? '(no longer exists)', message: flag.message, reporter: flag.reporter?.username ?? null, createdAt: flag.createdAt, status: flag.status, handledBy: flag.handledBy?.username ?? null, handledAt: flag.handledAt ?? null, handledNote: flag.handledNote ?? null }))
}

// Suggestions («Sugerir un cambio») are Flag documents: `resolved` is shown as
// «Aplicada» and `dismissed` as «Descartada».
export async function setFlagStatus({ ref, status, note, reviewer, apply = false }) {
  assertReviewer(reviewer, 'suggestions:review')
  if (!['resolved', 'dismissed'].includes(status)) throw new ReviewError('Status must be resolved or dismissed.')
  const flag = isId(ref) ? await Flag.findOne({ _id: ref, status: 'open' }).populate('reporter', 'username') : null
  if (!flag) throw new ReviewError(`No open flag matches «${ref}».`)
  const text = typeof note === 'string' ? note.trim().slice(0, 500) : ''
  const changes = [`mark flag ${flag._id} ${status}${text ? ` (${text})` : ''}`]
  if (apply) {
    flag.set({ status, handledBy: reviewer._id, handledAt: new Date(), handledNote: text || null })
    await flag.save()
    if (status === 'resolved') await refreshPoints(flag.reporter?._id)
    const page = flag.targetType === 'problem'
      ? await Problem.findById(flag.target).select('codigo titulo').lean()
      : await Theory.findById(flag.target).select('title').lean()
    const label = flag.targetType === 'problem' ? `${page?.codigo ?? 'Problema'} «${page?.titulo ?? ''}»` : `«${page?.title ?? 'Lección'}»`
    await recordReview({
      targetType: flag.targetType, target: flag.target, targetLabel: label, reviewer, action: status === 'resolved' ? 'applied' : 'dismissed',
      summary: `la sugerencia de @${flag.reporter?.username ?? 'cuenta eliminada'} en ${label}: «${flag.message.slice(0, 300)}»`, note: text || null,
    })
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}

// --- deleted problems -------------------------------------------------------------

export async function listDeleted() {
  const problems = await Problem.find({ deletedAt: { $ne: null } }).sort({ deletedAt: -1 }).populate('deletedBy', 'username').populate('author', 'username').select('codigo titulo deletedAt deletedBy author approvedAt').lean()
  return problems.map((p) => ({ id: String(p._id), codigo: p.codigo, titulo: p.titulo, author: p.author?.username ?? null, deletedBy: p.deletedBy?.username ?? null, deletedAt: p.deletedAt, wasPublished: Boolean(p.approvedAt) }))
}

export async function restoreProblem({ ref, reviewer, apply = false }) {
  assertReviewer(reviewer, 'content:restore')
  const problem = isId(ref) ? await Problem.findOne({ _id: ref, deletedAt: { $ne: null } }) : await Problem.findOne({ codigo: String(ref).toUpperCase(), deletedAt: { $ne: null } })
  if (!problem) throw new ReviewError(`No deleted problem matches «${ref}».`)
  const status = problem.approvedAt ? 'published' : 'draft'
  // The deletion withdrew whatever was waiting for review; put it back.
  const [withdrawn, pending] = await Promise.all([
    ProblemSubmission.findOne({ problem: problem._id, status: 'withdrawn' }).sort({ createdAt: -1 }),
    ProblemSubmission.exists({ problem: problem._id, status: 'pending' }),
  ])
  const reopen = withdrawn && !pending ? withdrawn : null
  const changes = [`restore ${problem.codigo} as ${status}`, ...(reopen ? [`put submission ${reopen._id} back in the review queue`] : [])]
  if (apply) {
    problem.set({ deletedAt: null, deletedBy: null, publicationStatus: status })
    await problem.save()
    await syncProblemExams(null, problem)
    if (reopen) {
      reopen.status = 'pending'
      await reopen.save()
    }
  }
  return { mode: apply ? 'applied' : 'dry-run', changes }
}
