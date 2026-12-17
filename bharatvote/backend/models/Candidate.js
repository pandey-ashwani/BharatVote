const mongoose = require('mongoose');

const manifestoSectionSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    summary: { type: String, required: true, trim: true },
    keyPoints: { type: [String], default: [] },
  },
  { _id: false }
);

const developmentPlanSchema = new mongoose.Schema(
  {
    sector: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    timeline: { type: String, default: '2026–2028', trim: true },
    estimatedImpact: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const candidateSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    fullName: {
      type: String,
      required: [true, 'Candidate name is required'],
      trim: true,
    },
    photoUrl: {
      type: String,
      default: '',
    },
    photoPublicId: {
      type: String,
      default: '',
    },
    partyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'PoliticalParty',
      required: [true, 'Political party is required'],
      index: true,
    },
    constituencyId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Constituency',
      required: [true, 'Constituency is required'],
      index: true,
    },
    age: {
      type: Number,
      min: 21,
      max: 100,
      default: 38,
    },
    education: {
      type: String,
      trim: true,
      default: 'Graduate',
    },
    experience: {
      type: String,
      trim: true,
      default: '',
    },
    biography: {
      type: String,
      required: [true, 'Biography is required'],
      trim: true,
      maxlength: 2000,
    },
    manifestoTitle: {
      type: String,
      trim: true,
      default: 'Vision for Inclusive Development',
    },
    manifestoSummary: {
      type: String,
      trim: true,
      default: '',
    },
    manifestoDocumentUrl: {
      type: String,
      default: '',
    },
    manifestoSections: {
      type: [manifestoSectionSchema],
      default: [],
    },
    developmentPlans: {
      type: [developmentPlanSchema],
      default: [],
    },
    verificationStatus: {
      type: String,
      enum: ['pending', 'verified', 'rejected'],
      default: 'pending',
      index: true,
    },
    verificationNotes: {
      type: String,
      default: '',
    },
    isFeatured: {
      type: Boolean,
      default: false,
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

candidateSchema.index({ constituencyId: 1, verificationStatus: 1 });

module.exports = mongoose.model('Candidate', candidateSchema);
