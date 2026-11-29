import mongoose from 'mongoose'
import { PUBLICATION_STATUSES, normalizeSlug } from './content.js'
import { PATH_TEMAS } from '../../../shared/pathTemas.js'

export const PATH_LEVELS = ['introductorio', 'omm', 'avanzado']

const pathSchema = new mongoose.Schema(
  {
    slug: { type: String, required: true, unique: true, immutable: true, trim: true, lowercase: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    level: { type: String, enum: PATH_LEVELS },
    temas: [{ type: String, enum: PATH_TEMAS }],
    publicationStatus: {
      type: String,
      enum: PUBLICATION_STATUSES,
      default: 'draft',
      index: true,
    },
  },
  { timestamps: true },
)

pathSchema.pre('validate', function normalizeAndValidatePath() {
  if (!this.slug) this.slug = normalizeSlug(this.title)
  if (this.slug) this.slug = normalizeSlug(this.slug)
  if (new Set(this.temas).size !== this.temas.length) this.invalidate('temas', 'Cada tema debe aparecer una sola vez.')
  if (this.temas.includes('General') && this.temas.length > 1) this.invalidate('temas', 'General solo corresponde a rutas de orientación.')
})

export default mongoose.model('Path', pathSchema)
