// ---------------------------------------------------------------------------
// SolutionProposal — «Proponer una solución» on a published problem. Anyone
// signed in may send one; an editor or admin reviews it in Revisión. Once
// approved it is shown on the problem page under «Soluciones de la comunidad»
// with credit to its author, and it counts for points and badges
// (server/src/lib/levels.js). The problem's own «Solución» never changes.
//
// status: pending → approved | rejected (with a reason), or withdrawn (the
// author took it back). One pending proposal per person per problem; many
// people may propose for the same problem.
//
// Edits of an APPROVED solution (all fields optional, so older documents need
// no migration; the public text is always `reviewedBody ?? body`):
//   editedBy/editedAt  an editor or admin changed the published text in place
//                      («Editado por @editor»); editedBy null after an
//                      author's edit was approved («Editado»).
//   pendingEdit        the author's own change, waiting in Revisión as an
//                      «Edición». The published text stays until it is
//                      approved; editing again replaces it (one per solution).
//                      `conflict` is set when an editor changes the published
//                      text while it waits.
//   editRejection      why the author's last change was not accepted.
// ---------------------------------------------------------------------------

import mongoose from 'mongoose'
import { SOLUTION_MAX } from '../lib/review/checks.js'

export const SOLUTION_PROPOSAL_MIN = 20
export const SOLUTION_STATUSES = ['pending', 'approved', 'rejected', 'withdrawn']
export const SOLUTION_REASON_MAX = 1000

const solutionProposalSchema = new mongoose.Schema(
  {
    problem: { type: mongoose.Schema.Types.ObjectId, ref: 'Problem', required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    body: { type: String, required: true, minlength: SOLUTION_PROPOSAL_MIN, maxlength: SOLUTION_MAX, immutable: true },
    reviewedBody: { type: String, minlength: SOLUTION_PROPOSAL_MIN, maxlength: SOLUTION_MAX },
    authorMessage: { type: String, maxlength: 500, default: '' },
    status: { type: String, enum: SOLUTION_STATUSES, default: 'pending' },
    reason: { type: String, trim: true, maxlength: SOLUTION_REASON_MAX, default: null },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    reviewedAt: { type: Date, default: null },
    editedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: undefined },
    editedAt: { type: Date, default: undefined },
    pendingEdit: {
      type: new mongoose.Schema({
        body: { type: String, required: true, minlength: SOLUTION_PROPOSAL_MIN, maxlength: SOLUTION_MAX },
        // The published text when the author wrote the edit (for the diff).
        baseBody: { type: String, maxlength: SOLUTION_MAX, default: '' },
        createdAt: { type: Date, required: true },
        conflict: { type: Boolean, default: false },
      }, { _id: false }),
      default: undefined,
    },
    editRejection: {
      type: new mongoose.Schema({
        reason: { type: String, trim: true, maxlength: SOLUTION_REASON_MAX },
        at: { type: Date },
      }, { _id: false }),
      default: undefined,
    },
  },
  { timestamps: true },
)

solutionProposalSchema.index({ status: 1, createdAt: 1 })
solutionProposalSchema.index({ problem: 1, status: 1, reviewedAt: 1 })
solutionProposalSchema.index({ problem: 1, author: 1 }, { unique: true, partialFilterExpression: { status: 'pending' }, name: 'one_pending_solution_per_person' })

export default mongoose.model('SolutionProposal', solutionProposalSchema)
