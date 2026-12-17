const mongoose = require('mongoose');

/**
 * VotingParticipation records ONLY that a voter participated in a specific demo election.
 * SECURITY REQUIREMENT: Never store candidateId or any candidate choice reference here.
 */
const votingParticipationSchema = new mongoose.Schema(
  {
    voterId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    voterProfileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'VoterProfile',
      required: true,
    },
    electionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Election',
      required: true,
    },
    constituencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Constituency',
      required: true,
    },
    receiptCode: {
      type: String,
      required: true,
      unique: true,
    },
    participatedAt: {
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

// Enforces one participation record per voter per election at database level
votingParticipationSchema.index({ voterId: 1, electionId: 1 }, { unique: true });
votingParticipationSchema.index({ electionId: 1, constituencyId: 1 });

module.exports = mongoose.model('VotingParticipation', votingParticipationSchema);
