const { z } = require('zod');
const PoliticalParty = require('../models/PoliticalParty');
const Candidate = require('../models/Candidate');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');

const createPartySchema = z.object({
  name: z.string().trim().min(2),
  shortName: z.string().trim().min(2).max(10).toUpperCase(),
  symbolName: z.string().trim().min(2),
  symbolIcon: z.string().trim().optional().default('Landmark'),
  colorHex: z.string().trim().optional().default('#142B4A'),
  foundedYear: z.coerce.number().int().min(1900).max(2030).optional().default(2020),
  ideology: z.string().trim().optional().default(''),
  headquarters: z.string().trim().optional().default('New Delhi (Demo)'),
  description: z.string().trim().optional().default(''),
  manifestoHighlights: z.array(z.string()).optional().default([]),
});

const listParties = asyncHandler(async (_req, res) => {
  const parties = await PoliticalParty.find().sort({ name: 1 }).lean();
  res.json({
    success: true,
    data: parties,
  });
});

const getPartyById = asyncHandler(async (req, res) => {
  const party = await PoliticalParty.findById(req.params.id).lean();
  if (!party) {
    throw new ApiError(404, 'Political party not found.');
  }

  const candidates = await Candidate.find({
    partyId: party._id,
    verificationStatus: 'verified',
  })
    .populate('constituencyId', 'name code state')
    .lean();

  res.json({
    success: true,
    data: {
      ...party,
      candidates,
    },
  });
});

const createParty = asyncHandler(async (req, res) => {
  const party = await PoliticalParty.create({ ...req.body, isSampleData: false });
  res.status(201).json({
    success: true,
    message: 'Political party created.',
    data: party,
  });
});

module.exports = {
  createPartySchema,
  listParties,
  getPartyById,
  createParty,
};
