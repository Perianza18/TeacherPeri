// Adds the external resources of data/mvpManifest.js that a database lacks,
// so they show in Entrenamiento › Recursos externos. The content importer
// refuses a database whose content was edited since; this only adds cards.
//
//   MONGO_EXTERNAL_RESOURCES_URI=<uri with /database> npm run db:add:external-resources      → dry run
//   ... EXTERNAL_RESOURCES_CONFIRM=<database> npm run db:add:external-resources -- --apply   → writes
//   On Atlas: npm run atlas:external-resources:test (or :prod) [-- --apply]
//
// A resource that exists (same id or title) is left exactly as it is, so
// re-runs change nothing. Never reads MONGO_URI and never prints the URI.
import mongoose from 'mongoose'
import Category from '../models/Category.js'
import List from '../models/List.js'
import Tag from '../models/Tag.js'
import Topic from '../models/Topic.js'
import { MVP_LISTS, buildMvpManifest, contentId } from '../data/mvpManifest.js'
import { TargetError, connectTarget, explicitTarget } from '../lib/scriptTarget.js'

const MODELS = { Category, Tag, Topic }
const REFERENCES = [['Category', 'omm'], ['Category', 'orientation'], ['Topic', 'orientation'], ['Tag', 'original']]
const RESOURCE_KEYS = new Set(MVP_LISTS.filter((list) => list.sourceUrl).map((list) => list.key))

export function externalResourcesTarget(env = process.env, apply = false) {
  return explicitTarget(env, { uriVar: 'MONGO_EXTERNAL_RESOURCES_URI', confirmVar: 'EXTERNAL_RESOURCES_CONFIRM', apply })
}

export async function addExternalResources({ apply = false } = {}) {
  // The category, topic and tag may have other ids in this database.
  const ids = new Map()
  const resolve = (model, key) => ids.get(`${model}:${key}`) || contentId(model, key)
  for (const [model, key] of REFERENCES) {
    const { _id, identity } = buildMvpManifest(resolve).find((entry) => entry.model === model && entry.key === key)
    const found = await MODELS[model].findOne({ $or: [{ _id }, identity] }).lean()
    if (!found) throw new TargetError(`This database has no ${model} «${key}». Import the content first.`)
    ids.set(`${model}:${key}`, String(found._id))
  }
  const added = []
  const kept = []
  for (const entry of buildMvpManifest(resolve).filter(({ model, key }) => model === 'List' && RESOURCE_KEYS.has(key))) {
    if (await List.exists({ $or: [{ _id: entry._id }, entry.identity] })) { kept.push(entry.data.title); continue }
    if (apply) await List.create({ _id: entry._id, ...entry.data })
    added.push(entry.data.title)
  }
  return { added, kept }
}

async function run() {
  const args = process.argv.slice(2)
  if (args.some((arg) => !['--apply', '--dry-run'].includes(arg)) || (args.includes('--apply') && args.includes('--dry-run'))) throw new TargetError('Use --dry-run (default) or --apply.')
  const apply = args.includes('--apply')
  const target = externalResourcesTarget(process.env, apply)
  await connectTarget(mongoose, target)
  const { added, kept } = await addExternalResources({ apply })
  console.log(`${apply ? 'Applied' : 'Dry run (nothing written)'} · database ${target.dbName}`)
  console.log(`${apply ? 'Added' : 'Would add'} ${added.length}${added.map((title) => `\n  + ${title}`).join('')}`)
  console.log(`Already there: ${kept.length}`)
}

if (process.argv[1]?.endsWith('/scripts/add-external-resources.js')) {
  run().catch((error) => {
    console.error(error instanceof TargetError ? error.message : 'The run did not finish. Run it again: resources already added are kept.')
    process.exitCode = 1
  }).finally(() => mongoose.disconnect())
}
