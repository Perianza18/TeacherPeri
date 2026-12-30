// Repairs exam folders made before the «exam or carpeta by content» rule
// (server/src/lib/examRepair.js): collapses double nesting, fixes the year of
// community exam problems and the exam titles («OMM · OMM 2026» → «OMM 2026»).
// Dry run by default; a second run changes nothing.
//   MONGO_EXAM_REPAIR_URI=<uri with /teacherperi> npm run db:repair:exam-folders            → dry run
//   MONGO_EXAM_REPAIR_URI=… EXAM_REPAIR_CONFIRM=teacherperi npm run db:repair:exam-folders -- --apply
// On Atlas: npm run atlas:repair-exams:test (or :prod) [-- --apply].
// Never reads MONGO_URI and never prints the URI.

import 'dotenv/config'
import mongoose from 'mongoose'
import { connectTarget, explicitTarget } from '../lib/scriptTarget.js'
import { repairExamFolders } from '../lib/examRepair.js'

export function examRepairTarget(env = process.env, apply = false) {
  return explicitTarget(env, { uriVar: 'MONGO_EXAM_REPAIR_URI', confirmVar: 'EXAM_REPAIR_CONFIRM', apply })
}

async function run() {
  const args = process.argv.slice(2)
  if (args.some((arg) => !['--apply', '--dry-run'].includes(arg)) || (args.includes('--apply') && args.includes('--dry-run'))) throw Object.assign(new Error('Use --dry-run (default) or --apply.'), { code: 'TARGET_ERROR' })
  const apply = args.includes('--apply')
  const target = examRepairTarget(process.env, apply)
  await connectTarget(mongoose, target)
  const { changes, flags } = await repairExamFolders({ apply })
  console.log([
    `Exam folder repair · ${apply ? 'applied' : 'dry-run'} · database: ${target.dbName}`,
    ...(changes.length ? changes.map((c) => `  - ${c}`) : ['  Nothing to change.']),
    ...(flags.length ? ['Needs a decision (not changed):', ...flags.map((f) => `  ! ${f}`)] : []),
    ...(apply ? [] : ['  Nothing was written.']),
  ].join('\n'))
}

if (process.argv[1]?.endsWith('/scripts/repair-exam-folders.js')) run().catch((error) => {
  const safe = error.code === 'TARGET_ERROR'
  console.error(`Exam folder repair stopped. ${safe ? error.message : 'Check the connection and the target database; credentials are never printed.'}`)
  process.exitCode = 1
}).finally(() => mongoose.disconnect())
