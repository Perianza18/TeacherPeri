// Cleans up the subtemas (data/topicCleanup.js) and applies the per-problem
// fixes (data/problemTopicFixes.js) on one database:
//
//   npm run atlas:clean-topics:<test|prod> [-- --report <file.json>] [-- --apply]
//
// Dry run by default: prints what would change. With --apply it first saves a
// backup of every document it will touch (in .tp-private/backups/, or the
// folder in TOPIC_CLEANUP_BACKUP_DIR), then writes everything in one
// transaction. Renames keep the Topic _id; merges move every reference to the
// surviving subtema and delete the old one; removals take the subtema off
// every document. Safe to run again: a cleaned database plans no changes.
import mongoose from 'mongoose'
import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { contentId } from '../data/mvpManifest.js'
import { PROBLEM_TOPIC_FIXES } from '../data/problemTopicFixes.js'
import { planTopicCleanup, problemsMissingSubtema } from '../lib/topicCleanup.js'
import { databaseOf } from './atlas.js'

const COLLECTIONS = ['problems', 'theories', 'lists', 'problemsubmissions']

function parseArgs(argv) {
  const args = { apply: false, report: null }
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--apply') args.apply = true
    else if (argv[i] === '--report' && argv[i + 1]) args.report = argv[++i]
    else throw new Error(`Unknown argument ${argv[i]}`)
  }
  return args
}

async function run() {
  const args = parseArgs(process.argv.slice(2))
  const uri = process.env.MONGO_TOPIC_CLEANUP_URI
  const dbName = databaseOf(uri)
  if (!uri || !dbName) throw new Error('MONGO_TOPIC_CLEANUP_URI is missing.')
  if (args.apply && process.env.TOPIC_CLEANUP_CONFIRM !== dbName) throw new Error('Writing needs TOPIC_CLEANUP_CONFIRM set to the database name.')
  await mongoose.connect(uri, { dbName, serverSelectionTimeoutMS: 15000, autoIndex: false, autoCreate: false })
  const db = mongoose.connection.db
  if (db.databaseName !== dbName) throw new Error('Unexpected database')

  const topics = await db.collection('topics').find({}).toArray()
  const docs = {}
  for (const name of COLLECTIONS) {
    const projection = name === 'problemsubmissions' ? { 'proposed.topics': 1 } : { topics: 1, codigo: 1, tema: 1, publicationStatus: 1 }
    docs[name] = await db.collection(name).find({}, { projection }).toArray()
  }
  const plan = planTopicCleanup({
    topics,
    docs,
    fixes: PROBLEM_TOPIC_FIXES,
    newId: (slug) => new mongoose.Types.ObjectId(contentId('Topic', slug)),
    requireAllFixCodes: dbName === 'teacherperi_prod',
  })

  const names = new Map([...topics, ...plan.creates].map((t) => [String(t._id), t.name]))
  for (const r of plan.renames) names.set(String(r._id), r.to)
  const label = (ids) => ids.map((id) => names.get(String(id)) || String(id)).join(', ')
  const deleted = new Set(plan.deletes.map((t) => String(t._id)))
  const topicsAfter = [...topics.filter((t) => !deleted.has(String(t._id))), ...plan.creates].map((t) => ({ ...t, name: names.get(String(t._id)) }))
  const updatedProblems = new Map(plan.updates.problems.map((u) => [String(u._id), u.after]))
  const published = docs.problems.filter((p) => p.publicationStatus === 'published').map((p) => ({ ...p, topics: updatedProblems.get(String(p._id)) || p.topics }))
  const missing = problemsMissingSubtema(published, topicsAfter)

  console.log(`${dbName}: rename ${plan.renames.length}, create ${plan.creates.length}, delete ${plan.deletes.length} subtemas`)
  for (const r of plan.renames) console.log(`  rename  ${r.from} → ${r.to}`)
  for (const t of plan.creates) console.log(`  create  ${t.name} (${t.slug})`)
  for (const t of plan.deletes) console.log(`  delete  ${t.name} (${t.slug})`)
  console.log(`  update  ${COLLECTIONS.map((name) => `${plan.updates[name].length} ${name}`).join(', ')}`)
  console.log(`  published problems with an área but no subtema of it afterwards: ${missing.length}`)
  if (plan.missingFixCodes.length) console.log(`  fixes for problems not in this database: ${plan.missingFixCodes.length}`)
  if (args.report) {
    await writeFile(args.report, JSON.stringify({
      database: dbName,
      problems: plan.updates.problems.map((u) => ({ codigo: u.codigo, before: label(u.before), after: label(u.after), ...(u.tema !== u.temaBefore ? { tema: `${u.temaBefore} → ${u.tema}` } : {}) })),
      missingSubtema: missing,
    }, null, 1))
    console.log(`  report written to ${args.report}`)
  }

  if (!args.apply) { console.log('Dry run: nothing written.'); await mongoose.disconnect(); return }

  const touched = {}
  for (const name of COLLECTIONS) {
    const ids = plan.updates[name].map((u) => u._id)
    touched[name] = ids.length ? await db.collection(name).find({ _id: { $in: ids } }).toArray() : []
  }
  const changedTopicIds = [...plan.deletes.map((t) => t._id), ...plan.renames.map((r) => r._id), ...[...plan.aliasAdds.keys()].map((id) => new mongoose.Types.ObjectId(id))]
  const backupDir = process.env.TOPIC_CLEANUP_BACKUP_DIR || path.resolve('.tp-private/backups')
  await mkdir(backupDir, { recursive: true })
  const backupFile = path.join(backupDir, `topics-${dbName}-${new Date().toISOString().replace(/[:.]/g, '-')}.json`)
  await writeFile(backupFile, JSON.stringify({ database: dbName, createdAt: new Date().toISOString(), topics: await db.collection('topics').find({ _id: { $in: changedTopicIds } }).toArray(), documents: touched }, null, 1), { flag: 'wx', mode: 0o600 })
  console.log(`Backup saved to ${backupFile}`)

  const now = new Date()
  await mongoose.connection.transaction(async (session) => {
    if (plan.creates.length) await db.collection('topics').insertMany(plan.creates.map((t) => ({ ...t, reviewStatus: 'approved', createdAt: now, updatedAt: now })), { session })
    for (const r of plan.renames) {
      const result = await db.collection('topics').updateOne({ _id: r._id, name: r.from }, { $set: { name: r.to, updatedAt: now } }, { session })
      if (result.matchedCount !== 1) throw new Error(`Topic ${r.from} changed meanwhile`)
    }
    for (const [id, aliases] of plan.aliasAdds) {
      await db.collection('topics').updateOne({ _id: new mongoose.Types.ObjectId(id) }, { $addToSet: { aliases: { $each: aliases } } }, { session })
    }
    for (const name of COLLECTIONS) {
      const field = name === 'problemsubmissions' ? 'proposed.topics' : 'topics'
      const ops = plan.updates[name].map((u) => ({ updateOne: {
        filter: { _id: u._id, [field]: { $eq: u.before } },
        update: { $set: { [field]: u.after, ...(name === 'problems' && u.tema !== u.temaBefore ? { tema: u.tema } : {}), updatedAt: now } },
      } }))
      if (!ops.length) continue
      const result = await db.collection(name).bulkWrite(ops, { session, ordered: true })
      if (result.matchedCount !== ops.length) throw new Error(`${name}: ${ops.length - result.matchedCount} documents changed meanwhile`)
    }
    if (plan.deletes.length) {
      const ids = plan.deletes.map((t) => t._id)
      for (const name of COLLECTIONS) {
        const field = name === 'problemsubmissions' ? 'proposed.topics' : 'topics'
        if (await db.collection(name).countDocuments({ [field]: { $in: ids } }, { session })) throw new Error(`${name} still points at a deleted subtema`)
      }
      await db.collection('topics').deleteMany({ _id: { $in: ids } }, { session })
    }
  })
  console.log('Applied in one transaction.')
  await mongoose.disconnect()
}

run().catch(async (error) => {
  console.error(`Stopped: ${error.message}`)
  await mongoose.disconnect().catch(() => {})
  process.exitCode = 1
})
