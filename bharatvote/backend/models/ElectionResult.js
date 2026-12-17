const mongoose = require('mongoose');

const candidateTallySchema = new mongoose.Schema(
  {
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Candidate',
      required: true,
    },
    candidateName: { type: String, required: true },
    partyId: { type: mongoose.Schema.Types.ObjectId, ref: 'PoliticalParty' },
    partyName: { type: String, default: '' },
    partyShortName: { type: String, default: '' },
    partyColor: { type: String, default: '#142B4A' },
    votesCount: { type: Number, default: 0, min: 0 },
    voteSharePercentage: { type: Number, default: 0, min: 0 },
    isWinner: { type: Boolean, default: false },
  },
  { _id: false }
);

const electionResultSchema = new mongoose.Schema(
  {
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
    totalEligibleVoters: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalVotesCast: {
      type: Number,
      default: 0,
      min: 0,
    },
    turnoutPercentage: {
      type: Number,
      default: 0,
      min: 0,
    },
    candidateTallies: {
      type: [candidateTallySchema],
      default: [],
    },
    winningCandidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Candidate',
      default: null,
    },
    isPublished: {
      type: Boolean,
      default: false,
      index: true,
    },
    publishedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    publishedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

electionResultSchema.index({ electionId: 1, constituencyId: 1 }, { unique: true });

module.exports = mongoose.model('ElectionResult', electionResultSchema);
