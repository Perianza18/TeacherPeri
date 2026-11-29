// WeeklyClose — marks a week whose rankings were closed and awarded
// (lib/rankings.js closeFinishedWeeks), so it is done only once.
import mongoose from 'mongoose'

const weeklyCloseSchema = new mongoose.Schema({ week: { type: Date, required: true, unique: true } }, { timestamps: true })

export default mongoose.model('WeeklyClose', weeklyCloseSchema)
