const mongoose = require('mongoose');

const politicalPartySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Party name is required'],
      unique: true,
      trim: true,
    },
    shortName: {
      type: String,
      required: [true, 'Party short name is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    symbolName: {
      type: String,
      required: true,
      trim: true,
    },
    symbolIcon: {
      type: String,
      default: 'Landmark',
    },
    colorHex: {
      type: String,
      default: '#142B4A',
    },
    foundedYear: {
      type: Number,
      default: 2020,
    },
    ideology: {
      type: String,
      trim: true,
      default: '',
    },
    headquarters: {
      type: String,
      trim: true,
      default: 'New Delhi (Demo)',
    },
    description: {
      type: String,
      trim: true,
      default: '',
    },
    manifestoHighlights: {
      type: [String],
      default: [],
    },
    logoUrl: {
      type: String,
      default: '',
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

module.exports = mongoose.model('PoliticalParty', politicalPartySchema);
