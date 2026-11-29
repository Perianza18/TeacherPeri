import mongoose from 'mongoose'
import { OMM_CURRICULUM } from '../data/ommCurriculum.js'
import { temasForPath } from '../data/pathTemas.js'
import { importTarget } from './import-mvp-content.js'

const assignments = new Map(OMM_CURRICULUM.paths.map((path) => [path.slug, temasForPath(path)]))

async function run() {
  const args = process.argv.slice(2)
  if (args.length > 1 || args.some((arg) => !['--apply', '--dry-run'].includes(arg))) throw new Error('Use --dry-run o --apply.')
  const apply = args.includes('--apply')
  const target = importTarget(process.env, apply)
  await mongoose.connect(target.uri, { dbName: target.dbName, autoCreate: false, autoIndex: false, serverSelectionTimeoutMS: 10000 })
  const db = mongoose.connection.db
  if (db.databaseName !== target.dbName) throw new Error('La base de datos no corresponde al destino.')

  async function migrate(session) {
    const paths = db.collection('paths')
    const exams = db.collection('exams')
    const rows = await paths.find({}, { projection: { slug: 1, temas: 1, tags: 1 }, session }).toArray()
    const unknown = rows.filter((row) => !assignments.has(row.slug))
    if (unknown.length) throw new Error(`Falta clasificar: ${unknown.map((row) => row.slug).join(', ')}`)
    const updates = rows.flatMap((row) => {
      const temas = assignments.get(row.slug)
      if (!Object.hasOwn(row, 'tags') && JSON.stringify(row.temas) === JSON.stringify(temas)) return []
      return [{ updateOne: { filter: { _id: row._id }, update: { $set: { temas }, $unset: { tags: '' } } } }]
    })
    const examFilter = { tags: { $exists: true } }
    const examCount = await exams.countDocuments(examFilter, { session })
    if (apply) {
      if (updates.length) await paths.bulkWrite(updates, { session })
      if (examCount) await exams.updateMany(examFilter, { $unset: { tags: '' } }, { session })
    }
    return { database: db.databaseName, apply, paths: updates.length, exams: examCount }
  }
  const report = apply ? await mongoose.connection.transaction(migrate) : await migrate()
  console.log(JSON.stringify(report))
}

run().catch((error) => {
  console.error(error instanceof mongoose.mongo.MongoError ? 'No se pudo completar la migración.' : error.message)
  process.exitCode = 1
}).finally(() => mongoose.disconnect())
