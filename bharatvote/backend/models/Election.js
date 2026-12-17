const mongoose = require('mongoose');

const electionSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Election title is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Election description is required'],
      trim: true,
    },
    electionType: {
      type: String,
      enum: ['lok_sabha', 'vidhan_sabha', 'municipal', 'panchayat', 'student'],
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: ['draft', 'upcoming', 'active', 'ended', 'results_published'],
      default: 'upcoming',
      index: true,
    },
    nominationStartDate: {
      type: Date,
      required: true,
    },
    nominationEndDate: {
      type: Date,
      required: true,
    },
    votingStartDate: {
      type: Date,
      required: true,
    },
    votingEndDate: {
      type: Date,
      required: true,
    },
    constituencyIds: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Constituency',
      },
    ],
    allowLiveTurnout: {
      type: Boolean,
      default: true,
    },
    resultsPublishedAt: {
      type: Date,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
    demoNotice: {
      type: String,
      default: 'Educational Demo Election Simulation Only — Not an official ECI election.',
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

electionSchema.index({ status: 1, votingStartDate: 1, votingEndDate: 1 });

module.exports = mongoose.model('Election', electionSchema);
