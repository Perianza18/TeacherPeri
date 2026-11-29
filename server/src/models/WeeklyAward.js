// ---------------------------------------------------------------------------
// WeeklyAward — a podium place in a closed weekly ranking (lib/rankings.js):
// the top 3 of «Problemas» and of «Soluciones» each week. It gives bonus
// points (counted in lib/badges.js) and, for the following week, the
// champion frame (User.championFrame). Written once when the week closes;
// later changes to the week's content never move it.
// ---------------------------------------------------------------------------

import mongoose from 'mongoose'

export const AWARD_TYPES = ['problems', 'solutions']

const weeklyAwardSchema = new mongoose.Schema(
  {
    week: { type: Date, required: true }, // Monday 00:00 in Mexico City
    type: { type: String, enum: AWARD_TYPES, required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rank: { type: Number, min: 1, max: 3, required: true },
    value: { type: Number, required: true },
    points: { type: Number, min: 0, required: true },
  },
  { timestamps: true },
)

weeklyAwardSchema.index({ week: 1, type: 1, user: 1 }, { unique: true })

export default mongoose.model('WeeklyAward', weeklyAwardSchema)
