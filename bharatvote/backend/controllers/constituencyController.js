const { z } = require('zod');
const Constituency = require('../models/Constituency');
const Candidate = require('../models/Candidate');
const Election = require('../models/Election');
const VoterProfile = require('../models/VoterProfile');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../services/auditService');

const constituencySchema = z.object({
  name: z.string().trim().min(2),
  code: z.string().trim().min(2).toUpperCase(),
  state: z.string().trim().min(2),
  district: z.string().trim().min(2),
  type: z.enum(['Lok Sabha', 'Vidhan Sabha', 'Municipal', 'Panchayat', 'Student']),
  pollingBoothsCount: z.coerce.number().int().min(1).optional().default(12),
  description: z.string().trim().optional().default(''),
  keyIssues: z.array(z.string().trim()).optional().default([]),
});

const listConstituencies = asyncHandler(async (req, res) => {
  const { state, district, type, search } = req.query;
  const filter = {};
  if (state) filter.state = state;
  if (district) filter.district = district;
  if (type) filter.type = type;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { code: { $regex: search, $options: 'i' } },
      { state: { $regex: search, $options: 'i' } },
      { district: { $regex: search, $options: 'i' } },
    ];
  }

  const constituencies = await Constituency.find(filter).sort({ state: 1, name: 1 }).lean();
  res.json({
    success: true,
    data: constituencies,
  });
});

const getConstituencyById = asyncHandler(async (req, res) => {
  const constituency = await Constituency.findById(req.params.id).lean();
  if (!constituency) {
    throw new ApiError(404, 'Constituency not found.');
  }

  const [candidates, elections, verifiedVotersCount] = await Promise.all([
    Candidate.find({ constituencyId: constituency._id, verificationStatus: 'verified' })
      .populate('partyId', 'name shortName symbolName symbolIcon colorHex')
      .lean(),
    Election.find({ constituencyIds: constituency._id })
      .select('title electionType status votingStartDate votingEndDate')
      .sort({ votingStartDate: -1 })
      .lean(),
    VoterProfile.countDocuments({
      constituencyId: constituency._id,
      verificationStatus: 'verified',
    }),
  ]);

  res.json({
    success: true,
    data: {
      ...constituency,
      verifiedVotersCount,
      candidates,
      elections,
    },
  });
});

const createConstituency = asyncHandler(async (req, res) => {
  const constituency = await Constituency.create({
    ...req.body,
    isSampleData: false,
  });

  await recordAuditLog({
    req,
    actor: req.user,
    action: 'CONSTITUENCY_CREATED',
    resourceType: 'Constituency',
    resourceId: constituency._id,
    details: { name: constituency.name, code: constituency.code },
  });

  res.status(201).json({
    success: true,
    message: 'Constituency created successfully.',
    data: constituency,
  });
});

const updateConstituency = asyncHandler(async (req, res) => {
  const updated = await Constituency.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });
  if (!updated) {
    throw new ApiError(404, 'Constituency not found.');
  }
  res.json({
    success: true,
    message: 'Constituency updated.',
    data: updated,
  });
});

module.exports = {
  constituencySchema,
  listConstituencies,
  getConstituencyById,
  createConstituency,
  updateConstituency,
};
