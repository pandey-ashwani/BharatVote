const mongoose = require('mongoose');

/**
 * AnonymousBallot stores ONLY the election, constituency, candidate choice, and random ballot token.
 * SECURITY REQUIREMENT: Never store userId, voterId, voterProfileId, or IP address here.
 */
const anonymousBallotSchema = new mongoose.Schema(
  {
    electionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Election',
      required: true,
      index: true,
    },
    constituencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Constituency',
      required: true,
      index: true,
    },
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Candidate',
      required: true,
      index: true,
    },
    ballotToken: {
      type: String,
      required: true,
      unique: true,
    },
    castAt: {
      type: Date,
      default: Date.now,
    },
    isDemo: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

anonymousBallotSchema.index({ electionId: 1, constituencyId: 1, candidateId: 1 });

module.exports = mongoose.model('AnonymousBallot', anonymousBallotSchema);
