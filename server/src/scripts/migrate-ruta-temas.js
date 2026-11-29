// One-time migration: Rutas get their temas and lose their etiquetas, and
// Exámenes lose their etiquetas. Problems keep theirs.
//
//   MONGO_RUTA_TEMAS_URI=<uri with /database> npm run db:migrate:ruta-temas                  → dry run
//   ... RUTA_TEMAS_CONFIRM=<database> npm run db:migrate:ruta-temas -- --apply                → writes
//   On Atlas: npm run atlas:ruta-temas:test (or :prod) [-- --apply]
//
// The temas come from server/src/data/pathTemas.js. A ruta whose slug is not
// classified there stops the run before anything is written. Writes happen in
// one transaction (needs a replica set). Re-runs change nothing.
import mongoose from 'mongoose'
import { OMM_CURRICULUM } from '../data/ommCurriculum.js'
import { temasForPath } from '../data/pathTemas.js'
import { TargetError, connectTarget, explicitTarget } from '../lib/scriptTarget.js'

export function rutaTemasTarget(env = process.env, apply = false) {
  return explicitTarget(env, { uriVar: 'MONGO_RUTA_TEMAS_URI', confirmVar: 'RUTA_TEMAS_CONFIRM', apply })
}

const ASSIGNED = new Map(OMM_CURRICULUM.paths.map((path) => [path.slug, temasForPath(path)]))

// rows: { _id, slug, temas?, tags? } from the paths collection.
// Returns the updates, plus the slugs that have no temas assigned.
export function planRutaTemas(rows, assigned = ASSIGNED) {
  const unknown = rows.filter((row) => !assigned.has(row.slug)).map((row) => row.slug)
  const updates = rows.filter((row) => assigned.has(row.slug)).flatMap((row) => {
    const temas = assigned.get(row.slug)
    const same = JSON.stringify(row.temas ?? null) === JSON.stringify(temas)
    if (same && !Object.hasOwn(row, 'tags')) return []
    return [{ _id: row._id, slug: row.slug, before: row.temas ?? [], temas }]
  })
  return { unknown, updates }
}

async function migrate(db, apply, session) {
  const paths = db.collection('paths')
  const exams = db.collection('exams')
  const rows = await paths.find({}, { projection: { slug: 1, temas: 1, tags: 1 }, session }).toArray()
  const { unknown, updates } = planRutaTemas(rows)
  if (unknown.length) throw new TargetError(`These rutas have no temas in server/src/data/pathTemas.js: ${unknown.join(', ')}. Nothing was written.`)
  const examFilter = { tags: { $exists: true } }
  const examCount = await exams.countDocuments(examFilter, { session })
  if (apply) {
    if (updates.length) await paths.bulkWrite(updates.map(({ _id, temas }) => ({ updateOne: { filter: { _id }, update: { $set: { temas }, $unset: { tags: '' } } } })), { session })
    if (examCount) await exams.updateMany(examFilter, { $unset: { tags: '' } }, { session })
  }
  return { rutas: rows.length, rutasChanged: updates.length, examsLosingTags: examCount, changes: updates.map(({ slug, temas }) => `${slug}: ${temas.join(', ')}`) }
}

async function run() {
  const args = process.argv.slice(2)
  if (args.some((arg) => !['--apply', '--dry-run'].includes(arg)) || (args.includes('--apply') && args.includes('--dry-run'))) throw new TargetError('Use --dry-run (default) or --apply.')
  const apply = args.includes('--apply')
  const target = rutaTemasTarget(process.env, apply)
  await connectTarget(mongoose, target)
  const db = mongoose.connection.db
  let report
  if (apply) await mongoose.connection.transaction(async (session) => { report = await migrate(db, true, session) })
  else report = await migrate(db, false)
  const { changes, ...summary } = report
  console.log(`${apply ? 'Applied' : 'Dry run (nothing written)'} · database ${target.dbName}`)
  console.log(JSON.stringify(summary))
  for (const line of changes) console.log(`  ${line}`)
}

if (process.argv[1]?.endsWith('/scripts/migrate-ruta-temas.js')) {
  run().catch((error) => {
    console.error(error instanceof TargetError ? error.message : 'The migration did not finish. Nothing is written unless the whole transaction succeeds.')
    process.exitCode = 1
  }).finally(() => mongoose.disconnect())
}
