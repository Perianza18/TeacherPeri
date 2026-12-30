// One-time migration: a problem whose «solución» is only a source note
// («Nota: El examen original no incluye respuestas ni soluciones.») gets that
// note in `sourceNote` and loses the solution, so the page stops offering
// «Ver solución razonada» for it.
//
//   MONGO_SOLUTION_NOTES_URI=<uri with /database> npm run db:migrate:solution-notes             → dry run
//   ... SOLUTION_NOTES_CONFIRM=<database> npm run db:migrate:solution-notes -- --apply          → writes
//   On Atlas: npm run atlas:solution-notes:test (or :prod) [-- --apply]
//
// A problem with pictures inside its solution is left alone (it still has
// something to show). Writes happen in one transaction (needs a replica set).
// Re-runs change nothing. Never reads MONGO_URI and never prints the URI.
import mongoose from 'mongoose'
import { noteOnlySolution } from '../lib/sourceNotes.js'
import { TargetError, connectTarget, explicitTarget } from '../lib/scriptTarget.js'

export function solutionNotesTarget(env = process.env, apply = false) {
  return explicitTarget(env, { uriVar: 'MONGO_SOLUTION_NOTES_URI', confirmVar: 'SOLUTION_NOTES_CONFIRM', apply })
}

// rows: { _id, codigo, solution, sourceNote?, images? } from the problems collection.
export function planSolutionNotes(rows) {
  return rows.flatMap((row) => {
    const note = noteOnlySolution(row.solution)
    if (!note) return []
    if ((row.images || []).some((entry) => entry.placement === 'solution')) return []
    if (row.sourceNote && row.sourceNote !== note) return []
    return [{ _id: row._id, codigo: row.codigo, sourceNote: note }]
  })
}

export async function migrateSolutionNotes(db, apply, session) {
  const problems = db.collection('problems')
  const rows = await problems.find({ solution: /^\s*Nota:/ }, { projection: { codigo: 1, solution: 1, sourceNote: 1, images: 1 }, session }).toArray()
  const updates = planSolutionNotes(rows)
  if (apply && updates.length) {
    await problems.bulkWrite(updates.map(({ _id, sourceNote }) => ({
      updateOne: { filter: { _id }, update: { $set: { sourceNote, updatedAt: new Date() }, $unset: { solution: '' } } },
    })), { session })
  }
  const notes = {}
  for (const { sourceNote } of updates) notes[sourceNote] = (notes[sourceNote] || 0) + 1
  return { candidates: rows.length, problemsChanged: updates.length, notes, codes: updates.map(({ codigo }) => codigo) }
}

async function run() {
  const args = process.argv.slice(2)
  if (args.some((arg) => !['--apply', '--dry-run'].includes(arg)) || (args.includes('--apply') && args.includes('--dry-run'))) throw new TargetError('Use --dry-run (default) or --apply.')
  const apply = args.includes('--apply')
  const target = solutionNotesTarget(process.env, apply)
  await connectTarget(mongoose, target)
  const db = mongoose.connection.db
  let report
  if (apply) await mongoose.connection.transaction(async (session) => { report = await migrateSolutionNotes(db, true, session) })
  else report = await migrateSolutionNotes(db, false)
  const { codes, notes, ...summary } = report
  console.log(`${apply ? 'Applied' : 'Dry run (nothing written)'} · database ${target.dbName}`)
  console.log(JSON.stringify(summary))
  for (const [note, count] of Object.entries(notes)) console.log(`  ${count} × ${note}`)
  console.log(`  ${codes.join(', ')}`)
}

if (process.argv[1]?.endsWith('/scripts/migrate-solution-notes.js')) {
  run().catch((error) => {
    console.error(error instanceof TargetError ? error.message : 'The migration did not finish. Nothing is written unless the whole transaction succeeds.')
    process.exitCode = 1
  }).finally(() => mongoose.disconnect())
}
