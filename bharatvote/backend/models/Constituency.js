const mongoose = require('mongoose');

const constituencySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Constituency name is required'],
      trim: true,
    },
    code: {
      type: String,
      required: [true, 'Constituency code is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
      index: true,
    },
    district: {
      type: String,
      required: [true, 'District is required'],
      trim: true,
      index: true,
    },
    type: {
      type: String,
      enum: ['Lok Sabha', 'Vidhan Sabha', 'Municipal', 'Panchayat', 'Student'],
      default: 'Lok Sabha',
      index: true,
    },
    registeredVotersCount: {
      type: Number,
      default: 0,
      min: 0,
    },
    pollingBoothsCount: {
      type: Number,
      default: 12,
      min: 1,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    keyIssues: {
      type: [String],
      default: [],
    },
    isSampleData: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

constituencySchema.index({ state: 1, district: 1, type: 1 });

module.exports = mongoose.model('Constituency', constituencySchema);
