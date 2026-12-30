// ---------------------------------------------------------------------------
// Community problem submissions: reading a proposal from a request, filling in
// the Problem fields that the author does not choose, and describing a
// person's own submissions. Used by the submissions API and the review tools.
// ---------------------------------------------------------------------------

import mongoose from 'mongoose'
import Category from '../models/Category.js'
import Problem from '../models/Problem.js'
import ProblemSubmission from '../models/ProblemSubmission.js'
import Tag from '../models/Tag.js'
import Topic from '../models/Topic.js'
import { publishedOrLegacyProblemQuery } from '../models/content.js'
import { examPathLabel, folderPath, pathYear } from './examFolders.js'
import { rootOf, topicsVisibleTo } from './topics.js'
import { parseImageList } from './images.js'
import { STATEMENT_MAX, SOLUTION_MAX } from './review/checks.js'

const MAX_TERMS = 10
const isId = (value) => typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
const unique = (values) => [...new Set(values.map(String))]

// Only these fields are read from the browser; anything else in the body
// (publicationStatus, status, author, codigo…) is ignored.
export function parseProposal(body = {}) {
  const enunciado = typeof body.enunciado === 'string' ? body.enunciado : ''
  const solution = typeof body.solution === 'string' ? body.solution : ''
  if (enunciado.length > STATEMENT_MAX) return { error: `El enunciado no puede pasar de ${STATEMENT_MAX} caracteres.` }
  if (solution.length > SOLUTION_MAX) return { error: `La solución no puede pasar de ${SOLUTION_MAX} caracteres.` }
  const ids = (value, label) => {
    if (value === undefined || value === null) return []
    if (!Array.isArray(value) || value.some((id) => !isId(id))) return { error: `La lista de ${label} no es válida.` }
    const list = unique(value)
    if (list.length > MAX_TERMS) return { error: `Elige como máximo ${MAX_TERMS} ${label}.` }
    return list
  }
  const topics = ids(body.topics, 'temas')
  if (topics.error) return topics
  const tags = ids(body.tags, 'etiquetas')
  if (tags.error) return tags
  const isExam = body.isExam === true
  let examFolder = null
  let problemNumber = null
  if (isExam) {
    if (body.examFolder != null && !isId(body.examFolder)) return { error: 'La carpeta de examen no es válida.' }
    examFolder = body.examFolder ?? null
    if (body.problemNumber !== undefined && body.problemNumber !== null && body.problemNumber !== '') {
      const number = Number(body.problemNumber)
      if (!Number.isInteger(number) || number < 1 || number > 999) return { error: 'El número de problema debe ser un entero entre 1 y 999.' }
      problemNumber = number
    }
  }
  const title = isExam && typeof body.title === 'string' ? body.title.trim() : ''
  if (title.length > 200) return { error: 'El título no puede pasar de 200 caracteres.' }
  const includesSolutionImages = body.includesSolutionImages === true
  const images = parseImageList(body.images, { allowSolution: includesSolutionImages })
  if (images.error) return images
  return { proposal: { enunciado, solution, topics, tags, isExam, examFolder, problemNumber, ...(isExam ? { title } : {}), images: images.images, ...(includesSolutionImages ? { includesSolutionImages } : {}) } }
}

// Topics and tags by id. By default only approved topics; `userId` adds the
// ones that person proposed and are still in review; `includePending` adds
// everyone's (the review screen). Rejected topics are never included.
export async function vocabulary({ userId = null, includePending = false } = {}) {
  const topicFilter = includePending ? { reviewStatus: { $ne: 'rejected' } } : null
  const [topics, tags] = await Promise.all([topicFilter ? Topic.find(topicFilter).lean() : topicsVisibleTo(userId), Tag.find().lean()])
  return {
    topics: new Map(topics.map((topic) => [String(topic._id), topic])),
    tags: new Map(tags.map((tag) => [String(tag._id), tag])),
  }
}

// Statements to compare against when the AUTHOR saves: public problems plus
// their own. (The admin review compares against every problem.)
export async function comparableProblemsFor(userId, exceptProblemId = null) {
  const filter = { $or: [publishedOrLegacyProblemQuery(), { author: userId, deletedAt: null }] }
  if (exceptProblemId) filter._id = { $ne: exceptProblemId }
  return Problem.find(filter).select('codigo enunciado').lean()
}

// The Problem fields an author does not pick. `folders` must contain the exam
// folder and its ancestors. `current` is the live Problem when editing.
export function derivedProblemFields(proposal, { folders, topics, current = null, now = new Date() }) {
  const path = proposal.isExam && proposal.examFolder ? examPathLabel(proposal.examFolder, folders) : []
  // «OMM › 2026» and «OMM › OMM 2026» both mean 2026 (examFolders.pathYear).
  const year = pathYear(path) || String(now.getFullYear())
  // «tema» is the área (Combinatoria), even when the first pick is a subtema.
  const firstTopic = proposal.topics.map((id) => rootOf(id, topics)).find(Boolean)
  const keptCategories = (current?.categories || []).filter((id) => {
    const folder = (folders instanceof Map ? folders : new Map(folders.map((f) => [String(f._id), f]))).get(String(id))
    return folder ? folder.kind !== 'exam' : true
  }).map(String)
  return {
    titulo: proposal.isExam
      ? proposal.title || (proposal.problemNumber ? `Problema ${proposal.problemNumber}` : 'Problema')
      : 'Problema propuesto',
    año: year,
    tema: firstTopic?.name || 'Por clasificar',
    tipo: proposal.isExam ? 'Examen' : 'Comunidad',
    competition: proposal.isExam && path.length ? path[0] : null,
    problemNumber: proposal.isExam ? proposal.problemNumber : null,
    categories: unique([...keptCategories, ...(proposal.isExam && proposal.examFolder ? [proposal.examFolder] : [])]),
  }
}

// Next readable code for a community problem: U-00001, U-00002, …
export async function nextCommunityCode() {
  const last = await Problem.findOne({ codigo: /^U-\d{5,}$/ }).sort({ codigo: -1 }).select('codigo').lean()
  const next = last ? Number(last.codigo.slice(2)) + 1 : 1
  return `U-${String(next).padStart(5, '0')}`
}

function editableExamTitle(problem, path) {
  const number = problem.problemNumber ? `Problema ${problem.problemNumber}` : 'Problema'
  const oldTitle = [...path, ...(problem.problemNumber ? [number] : [])].join(' · ')
  return [number, oldTitle].includes(problem.titulo) ? '' : problem.titulo || ''
}

// The proposal a Problem currently represents (what the edit form starts from
// when nothing is pending).
export function proposalFromProblem(problem, folders) {
  const byId = folders instanceof Map ? folders : new Map(folders.map((f) => [String(f._id), f]))
  const examFolder = (problem.categories || []).map(String).find((id) => byId.get(id)?.kind === 'exam') || null
  return {
    enunciado: problem.enunciado,
    solution: problem.solution || '',
    topics: (problem.topics || []).map(String),
    tags: (problem.tags || []).map(String),
    ...(examFolder ? { title: editableExamTitle(problem, examPathLabel(examFolder, byId)) } : {}),
    isExam: Boolean(examFolder),
    examFolder,
    problemNumber: examFolder ? problem.problemNumber ?? null : null,
    images: proposalImages(problem.images),
  }
}

export function proposalImages(images) {
  return (images ?? []).map(({ image, alt, placement }) => ({ image: String(image), alt, placement: placement ?? 'statement' }))
}

// Earlier submissions only carried the statement images. Preserve the
// solution pictures already on the problem when applying such a proposal.
export function submissionImages(proposal, currentImages) {
  const images = proposalImages(proposal.images)
  if (proposal.includesSolutionImages) return images
  return [...images, ...proposalImages(currentImages).filter((entry) => entry.placement === 'solution')]
}

// What the author sees in «Mis envíos».
//   pending            → new problem, waiting for review
//   rejected           → new problem, rejected (reason shown)
//   published          → live, nothing waiting
//   published-pending  → live, a change is waiting for review
//   published-rejected → live, the last change was rejected
export function submissionState(problem, latest) {
  if (problem.publicationStatus === 'published') {
    if (latest?.status === 'pending') return 'published-pending'
    if (latest?.status === 'rejected' && latest.kind === 'edit') return 'published-rejected'
    return 'published'
  }
  if (latest?.status === 'rejected') return 'rejected'
  return 'pending'
}

export async function ownSubmissionViews(userId, problemIds = null) {
  const filter = { author: userId, deletedAt: null }
  if (problemIds) filter._id = { $in: problemIds }
  const problems = await Problem.find(filter).sort({ updatedAt: -1 }).lean()
  if (!problems.length) return []
  const [submissions, folders, { topics, tags }] = await Promise.all([
    ProblemSubmission.find({ problem: { $in: problems.map((p) => p._id) }, status: { $in: ['pending', 'approved', 'rejected'] } }).sort({ createdAt: -1 }).lean(),
    Category.find({ kind: 'exam' }).lean(),
    vocabulary({ userId }),
  ])
  const latestByProblem = new Map()
  for (const submission of submissions) if (!latestByProblem.has(String(submission.problem))) latestByProblem.set(String(submission.problem), submission)
  const byId = new Map(folders.map((folder) => [String(folder._id), folder]))
  return problems.map((problem) => {
    const latest = latestByProblem.get(String(problem._id)) || null
    const pending = latest?.status === 'pending' ? latest : null
    const live = proposalFromProblem(problem, byId)
    const proposal = pending ? { ...pending.proposed, topics: pending.proposed.topics.map(String), tags: pending.proposed.tags.map(String), examFolder: pending.proposed.examFolder ? String(pending.proposed.examFolder) : null, images: submissionImages(pending.proposed, live.images) } : live
    const folder = proposal.examFolder ? byId.get(String(proposal.examFolder)) : null
    return {
      _id: problem._id,
      codigo: problem.codigo,
      titulo: problem.titulo,
      state: submissionState(problem, latest),
      isPublic: problem.publicationStatus === 'published',
      enunciado: problem.enunciado,
      proposal,
      examFolderPath: folder ? folderPath(folder._id, byId) : [],
      examFolderPending: folder?.reviewStatus === 'pending',
      topics: proposal.topics.map((id) => topics.get(id)).filter(Boolean).map((t) => ({ _id: t._id, name: t.name })),
      tags: proposal.tags.map((id) => tags.get(id)).filter(Boolean).map((t) => ({ _id: t._id, label: t.label })),
      latest: latest ? { kind: latest.kind, status: latest.status, reason: latest.reason, reviewedAt: latest.reviewedAt, createdAt: latest.createdAt, checks: latest.checks } : null,
      createdAt: problem.createdAt,
      updatedAt: problem.updatedAt,
    }
  })
}

export function sameProposal(a, b) {
  const sorted = (list) => [...(list || [])].map(String).sort().join(',')
  return (a.title || '') === (b.title || '') && a.enunciado === b.enunciado && (a.solution || '') === (b.solution || '') && sorted(a.topics) === sorted(b.topics) && sorted(a.tags) === sorted(b.tags) &&
    Boolean(a.isExam) === Boolean(b.isExam) && String(a.examFolder ?? '') === String(b.examFolder ?? '') && (a.problemNumber ?? null) === (b.problemNumber ?? null) &&
    JSON.stringify(submissionImages(a, b.images)) === JSON.stringify(proposalImages(b.images))
}
