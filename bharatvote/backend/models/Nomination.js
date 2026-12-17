const mongoose = require('mongoose');

const nominationSchema = new mongoose.Schema(
  {
    candidateId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Candidate',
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
    partyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PoliticalParty',
      required: true,
    },
    status: {
      type: String,
      enum: ['submitted', 'under_review', 'approved', 'rejected', 'withdrawn'],
      default: 'submitted',
      index: true,
    },
    statement: {
      type: String,
      trim: true,
      default: '',
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    reviewedAt: {
      type: Date,
    },
    reviewRemarks: {
      type: String,
      trim: true,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

nominationSchema.index({ candidateId: 1, electionId: 1 }, { unique: true });
nominationSchema.index({ electionId: 1, constituencyId: 1, status: 1 });

module.exports = mongoose.model('Nomination', nominationSchema);
