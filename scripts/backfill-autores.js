import { parseArgs } from 'node:util'
import mongoose from 'mongoose'
import { atlasUri, TARGETS } from '../server/src/scripts/atlas.js'
import { publishedOrLegacyProblemQuery } from '../server/src/models/content.js'

async function backfill(db, apply) {
  const published = publishedOrLegacyProblemQuery()
  const links = db.collection('problems').aggregate([
    { $match: published },
    { $lookup: { from: 'problemsubmissions', localField: '_id', foreignField: 'problem',
      pipeline: [{ $match: { kind: 'create', status: 'approved' } }, { $project: { author: 1 } }], as: 'submissions' } },
    { $match: { 'submissions.0': { $exists: true } } },
    { $project: { codigo: 1, author: 1, submitters: { $setUnion: ['$submissions.author', []] } } },
    { $lookup: { from: 'users', localField: 'submitters', foreignField: '_id', pipeline: [{ $project: { _id: 1 } }], as: 'users' } },
    { $sort: { codigo: 1 } },
  ])
  const report = { database: db.databaseName, mode: apply ? 'apply' : 'dry-run', linked: 0, alreadyCorrect: 0, eligible: 0, updated: 0, missingUsers: [], conflicts: [], changedDuringRun: [] }
  for await (const problem of links) {
    report.linked++
    const missing = problem.submitters.filter((id) => !problem.users.some((user) => user._id.equals(id)))
    if (missing.length || !problem.submitters.length) report.missingUsers.push({ codigo: problem.codigo, submitters: missing.map(String) })
    if (problem.submitters.length !== 1) {
      report.conflicts.push(problem.codigo)
      continue
    }
    if (missing.length) continue
    const [author] = problem.submitters
    if (author.equals(problem.author)) {
      report.alreadyCorrect++
      continue
    }
    if (problem.author) {
      report.conflicts.push(problem.codigo)
      continue
    }
    report.eligible++
    if (apply) {
      const result = await db.collection('problems').updateOne({ ...published, _id: problem._id, author: null }, { $set: { author } })
      report.updated += result.modifiedCount
      if (!result.modifiedCount) report.changedDuringRun.push(problem.codigo)
    }
  }
  return report
}

async function main() {
  const { values } = parseArgs({ options: { db: { type: 'string' }, apply: { type: 'boolean' }, 'dry-run': { type: 'boolean' } } })
  const target = Object.keys(TARGETS).find((key) => TARGETS[key].dbName === values.db)
  if (!target || (values.apply && values['dry-run'])) throw new Error('Use --db teacherperi or --db teacherperi_prod and choose --dry-run or --apply.')
  const { uri, dbName } = atlasUri(process.env, target)
  const client = new mongoose.mongo.MongoClient(uri, { serverSelectionTimeoutMS: 12000 })
  try {
    await client.connect()
    const db = client.db()
    if (db.databaseName !== dbName) throw new Error('Database name does not match the requested target.')
    console.log(JSON.stringify(await backfill(db, Boolean(values.apply)), null, 2))
  } finally {
    await client.close()
  }
}

main().catch((error) => {
  console.error('Author backfill stopped:', error.message.replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[connection string]'))
  process.exitCode = 1
})
