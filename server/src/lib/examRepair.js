// ---------------------------------------------------------------------------
// One-off repair for exam folders created before the «exam or carpeta by
// content» rule (docs/SUBMISSIONS.md, «Carpetas de examen»).
//
// 1. Double nesting: a folder that holds nothing but ONE subfolder which
//    repeats it («OMM 2026 › 2026», «IGO › IGO») is collapsed. The
//    subfolder's problems and exam move up to the folder, keeping their
//    numbers, «Problema N» titles and «Propuesto por @usuario» credit; the
//    emptied subfolder is marked rejected (hidden, nothing is deleted).
// 2. Year of community exam problems: «OMM › OMM 2026» or «USAMO › USAMO
//    2020» gave the problem the year it was approved in, not the exam's.
// 3. Exam titles: every folder exam is brought in line with
//    examFieldsFromPath, so «OMM · OMM 2026» becomes «OMM 2026».
// 4. A folder with problems AND subfolders is only reported, never changed.
//
// With apply=false nothing is written; `changes` and `flags` say what would
// happen. Safe to run again: a second run changes nothing.
// ---------------------------------------------------------------------------

import Category from '../models/Category.js'
import Exam from '../models/Exam.js'
import Problem from '../models/Problem.js'
import { normalizeSlug } from '../models/content.js'
import { BARE_YEAR, examPathLabel, folderPath, pathYear, yearInName } from './examFolders.js'
import { examFolderMap, syncAllFolderExams } from './examSync.js'

const COMMUNITY_CODE = /^U-\d{5,}$/

// Does the only subfolder `child` just repeat its parent?
export function repeatsParent(parentName, childName) {
  if (normalizeSlug(parentName) === normalizeSlug(childName)) return true
  return BARE_YEAR.test(childName) && yearInName(parentName) === childName
}

const live = (folders) => [...folders.values()].filter((folder) => folder.reviewStatus !== 'rejected')
const childrenOf = (id, folders) => live(folders).filter((folder) => String(folder.parent ?? '') === String(id))
const label = (id, folders) => `«${folderPath(id, folders).join(' › ')}»`

async function collapseDoubleNesting(folders, { apply }) {
  const changes = []
  for (const parent of live(folders)) {
    if (!parent.parent) continue
    const kids = childrenOf(parent._id, folders)
    if (kids.length !== 1) continue
    const [child] = kids
    if (childrenOf(child._id, folders).length || !repeatsParent(parent.name, child.name)) continue
    if (await Problem.exists({ categories: parent._id, deletedAt: null })) continue
    const problems = await Problem.find({ categories: child._id }).select('codigo categories sourceAttribution').sort({ problemNumber: 1, codigo: 1 }).lean()
    const exams = await Exam.find({ categories: child._id }).select('_id').lean()
    changes.push(`collapse ${label(child._id, folders)} into ${label(parent._id, folders)}: move ${problems.length} problem(s) (${problems.map((p) => p.codigo).join(', ') || 'none'}) and ${exams.length} exam(s) up, hide the empty «${child.name}»`)
    if (!apply) continue
    const oldPath = folderPath(child._id, folders).slice(1).join(' › ')
    const newPath = folderPath(parent._id, folders).slice(1).join(' › ')
    for (const problem of problems) {
      const categories = problem.categories.map((id) => (String(id) === String(child._id) ? parent._id : id))
      const credit = problem.sourceAttribution?.startsWith(`${oldPath}. Propuesto por @`) ? `${newPath}${problem.sourceAttribution.slice(oldPath.length)}` : problem.sourceAttribution
      await Problem.updateOne({ _id: problem._id }, { $set: { categories, ...(credit !== problem.sourceAttribution ? { sourceAttribution: credit } : {}) } })
    }
    await Exam.updateMany({ categories: child._id }, { $set: { 'categories.$': parent._id } })
    await Category.updateOne({ _id: child._id }, { $set: { reviewStatus: 'rejected', reviewReason: `Se unió con la carpeta «${parent.name}».` } })
  }
  return changes
}

async function fixProblemYears(folders, { apply }) {
  const changes = []
  const ids = [...folders.keys()]
  const problems = await Problem.find({ codigo: COMMUNITY_CODE, tipo: 'Examen', categories: { $in: ids } }).select('codigo año categories').sort({ codigo: 1 }).lean()
  for (const problem of problems) {
    const folderId = problem.categories.map(String).find((id) => folders.has(id))
    const year = pathYear(examPathLabel(folderId, folders))
    if (!year || problem.año === year) continue
    changes.push(`set the year of ${problem.codigo} in ${label(folderId, folders)} from ${problem.año ?? '(none)'} to ${year}`)
    if (apply) await Problem.updateOne({ _id: problem._id }, { $set: { año: year } })
  }
  return changes
}

async function mixedFolders(folders) {
  const flags = []
  for (const folder of live(folders)) {
    if (!folder.parent || !childrenOf(folder._id, folders).length) continue
    const count = await Problem.countDocuments({ categories: folder._id, deletedAt: null })
    if (count) flags.push(`${label(folder._id, folders)} holds ${count} problem(s) AND subfolders: decide by hand which one it is`)
  }
  return flags
}

export async function repairExamFolders({ apply = false } = {}) {
  let folders = await examFolderMap()
  const changes = await collapseDoubleNesting(folders, { apply })
  if (apply) folders = await examFolderMap()
  changes.push(...await fixProblemYears(folders, { apply }))
  changes.push(...await syncAllFolderExams({ apply }))
  return { changes, flags: await mixedFolders(folders) }
}
