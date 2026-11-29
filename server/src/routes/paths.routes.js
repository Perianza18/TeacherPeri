import { Router } from 'express'
import PathCompletion from '../models/PathCompletion.js'
import { requireAuth } from '../middleware/auth.js'
import Step from '../models/Step.js'
import { PATH_TEMAS } from '../../../shared/pathTemas.js'
import { validObjectId } from './library.utils.js'
import {
  descendantLeafIds,
  progressForUser,
  publicPathDetail,
  publishedPath,
  publishedPathDiscovery,
  validTraversal,
} from './paths.utils.js'

const router = Router()

router.get('/', async (req, res) => {
  if (typeof req.query.traversal === 'string') {
    const slugs = req.query.traversal.split('/').filter(Boolean)
    const paths = await validTraversal(slugs)
    if (!paths) return res.status(404).json({ error: 'La ruta solicitada no existe o no está publicada.' })
    const current = paths.at(-1)
    return res.json({
      breadcrumbs: paths.map(({ slug, title }) => ({ slug, title })),
      path: await publicPathDetail(current),
    })
  }

  let contentPaths = null
  if (req.query.contentType || req.query.contentId) {
    if (!['Problem', 'Theory', 'List', 'Exam'].includes(req.query.contentType) || !validObjectId(req.query.contentId)) return res.status(400).json({ error: 'Referencia de contenido inválida.' })
    contentPaths = new Set((await Step.find({ teacherperiReferences: { $elemMatch: { contentType: req.query.contentType, target: req.query.contentId } } }).select('path').lean()).map((s) => String(s.path)))
  }
  const { tema } = req.query
  if (tema !== undefined && !PATH_TEMAS.includes(tema)) return res.status(400).json({ error: 'El tema de la ruta es inválido.' })
  const items = await publishedPathDiscovery(req.query.q, tema)
  res.json({ items: contentPaths ? items.filter((p) => contentPaths.has(String(p._id))) : items })
})

router.get('/:slug/progress', requireAuth, async (req, res) => {
  const path = await publishedPath(req.params.slug)
  if (!path) return res.status(404).json({ error: 'Esa Ruta no existe o no está publicada.' })
  res.json(await progressForUser(path, req.userId))
})

router.put('/:slug/completion', requireAuth, async (req, res) => {
  if (typeof req.body.completed !== 'boolean') {
    return res.status(400).json({ error: 'completed debe ser verdadero o falso.' })
  }
  const path = await publishedPath(req.params.slug)
  if (!path) return res.status(404).json({ error: 'Esa Ruta no existe o no está publicada.' })
  const leaves = await descendantLeafIds(path)
  if (path.kind !== 'leaf' || leaves.size !== 1 || !leaves.has(path._id.toString())) {
    return res.status(400).json({ error: 'Solo las Rutas hoja pueden marcarse como completadas.' })
  }

  if (req.body.completed) {
    await PathCompletion.updateOne(
      { user: req.userId, path: path._id },
      { $setOnInsert: { completedAt: new Date() } },
      { upsert: true },
    )
  } else {
    await PathCompletion.deleteOne({ user: req.userId, path: path._id })
  }

  res.json({
    completed: req.body.completed,
    progress: await progressForUser(path, req.userId),
  })
})

router.get('/:slug', async (req, res) => {
  const path = await publishedPath(req.params.slug)
  if (!path) return res.status(404).json({ error: 'Esa Ruta no existe o no está publicada.' })
  res.json({
    breadcrumbs: [{ slug: path.slug, title: path.title }],
    path: await publicPathDetail(path),
  })
})

export default router
