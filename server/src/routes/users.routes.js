import { Router } from 'express'
import mongoose from 'mongoose'
import Notification from '../models/Notification.js'
import User from '../models/User.js'
import { requireAuth, requirePermission } from '../middleware/auth.js'
import { recordRevision } from '../lib/contentEdits.js'
import { canAssignRole, LEGACY_ROLES, ROLES, roleOf } from '../lib/permissions.js'
import { decision } from '../lib/review/service.js'

const router = Router()
const isId = (value) => typeof value === 'string' && mongoose.isObjectIdOrHexString(value)
const escape = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const storedRoles = (role) => [role, ...Object.keys(LEGACY_ROLES).filter((value) => LEGACY_ROLES[value] === role)]
const STAFF_ROLES = [...storedRoles('editor'), ...storedRoles('admin')]
const ADMIN_ROLES = storedRoles('admin')
const LABELS = { user: 'Usuario', editor: 'Editor', admin: 'Admin' }
const FIELDS = 'username email role createdAt teamRankingIncluded'

router.use(requireAuth, requirePermission('roles:assign-editor'))

const view = (user) => ({
  _id: user._id,
  username: user.username,
  email: user.email,
  role: roleOf(user),
  createdAt: user.createdAt,
  teamRankingIncluded: user.teamRankingIncluded !== false,
})

router.get('/', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : ''
  const { role } = req.query
  if (role !== undefined && !ROLES.includes(role)) return res.status(400).json({ error: 'El rol no es válido.' })
  const filter = q ? { $or: [{ username: new RegExp(escape(q), 'i') }, { email: new RegExp(escape(q), 'i') }] } : {}
  if (role) filter.role = role === 'user' ? { $nin: STAFF_ROLES } : { $in: storedRoles(role) }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1, _id: -1 }).limit(100).select(FIELDS).lean(),
    User.countDocuments(filter),
  ])
  res.json({ items: users.map(view), total })
})

router.put('/:id/ranking', async (req, res) => {
  const { included } = req.body ?? {}
  if (typeof included !== 'boolean') return res.status(400).json({ error: 'La opción del ranking no es válida.' })
  if (!isId(req.params.id)) return res.status(404).json({ error: 'Esa cuenta no existe.' })
  const user = await User.findOneAndUpdate(
    { _id: req.params.id, role: { $in: STAFF_ROLES } },
    { $set: { teamRankingIncluded: included } },
    { new: true, runValidators: true },
  ).select(FIELDS).lean()
  if (!user) return res.status(404).json({ error: 'Esa cuenta no pertenece al equipo.' })
  res.json(view(user))
})

// Standalone development uses one writer. On a replica set, the actor write
// also makes concurrent demotions conflict across app instances.
let roleChanges = Promise.resolve()

async function changeRole({ id, actorId, role }) {
  const actorFilter = { _id: actorId, role: { $in: ADMIN_ROLES } }
  const forbidden = { status: 403, error: 'No tienes permiso para hacer esto.' }
  if (!await User.exists(actorFilter)) return forbidden
  const user = await User.findById(id).select(FIELDS).lean()
  if (!user) return { status: 404, error: 'Esa cuenta no existe.' }
  const before = roleOf(user)
  if (before === role) return { status: 400, error: 'La cuenta ya tiene ese rol.' }
  if (role === 'admin' && before !== 'editor') return { status: 400, error: 'Solo se puede nombrar Admin a una cuenta Editor.' }
  if (before === 'admin') {
    const other = await User.exists({ _id: { $ne: user._id }, role: { $in: ADMIN_ROLES } })
    if (!other) return { status: 409, error: 'Es la última cuenta admin; no se le puede quitar el rol.' }
    if (String(user._id) === actorId) return { status: 403, error: 'No puedes quitarte tu propio rol de Admin.' }
  }

  const actor = await User.updateOne(actorFilter, { $inc: { __v: 1 } })
  if (!actor.matchedCount) return forbidden
  const saved = await User.findOneAndUpdate(
    { _id: user._id, role: user.role ?? null },
    { $set: { role } },
    { new: true, runValidators: true },
  ).select(FIELDS).lean()
  if (!saved) return { status: 409, error: 'El rol de esta cuenta cambió. Recarga la página.' }

  await recordRevision({
    targetType: 'user', target: user._id, targetLabel: `@${user.username}`, editorId: actorId,
    changes: [{ field: 'role', label: 'Rol', before: LABELS[before], after: LABELS[role] }],
  })
  await Notification.create({
    user: user._id, type: 'role-changed', message: `Tu rol cambió de ${LABELS[before]} a ${LABELS[role]}.`,
  })
  return { user: view(saved) }
}

router.put('/:id/role', async (req, res) => {
  const role = req.body?.role
  if (!canAssignRole({ role: req.userRole }, role)) return res.status(400).json({ error: 'El rol no es válido.' })
  const id = req.params.id
  if (!isId(id)) return res.status(404).json({ error: 'Esa cuenta no existe.' })
  const result = roleChanges.then(() => decision({ apply: true, id, actorId: String(req.userId), role }, changeRole))
  roleChanges = result.catch(() => {})
  const { user, status, error } = await result
  if (error) return res.status(status).json({ error })
  res.json(user)
})

export default router
