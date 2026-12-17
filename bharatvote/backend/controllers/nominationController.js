const { z } = require('zod');
const Nomination = require('../models/Nomination');
const Candidate = require('../models/Candidate');
const Election = require('../models/Election');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../services/auditService');

const submitNominationSchema = z.object({
  electionId: z.string().min(1, 'Election is required'),
  constituencyId: z.string().optional(),
  statement: z.string().trim().max(500).optional().default(''),
});

const listNominations = asyncHandler(async (req, res) => {
  const { electionId, status } = req.query;
  const filter = {};
  if (electionId) filter.electionId = electionId;
  if (status) filter.status = status;

  if (req.user.role === 'candidate') {
    const candidate = await Candidate.findOne({ userId: req.user._id });
    if (!candidate) {
      return res.json({ success: true, data: [] });
    }
    filter.candidateId = candidate._id;
  }

  const nominations = await Nomination.find(filter)
    .populate('candidateId', 'fullName photoUrl verificationStatus partyId constituencyId')
    .populate('electionId', 'title electionType status nominationStartDate nominationEndDate votingStartDate votingEndDate')
    .populate('constituencyId', 'name code state district')
    .populate('partyId', 'name shortName symbolName colorHex')
    .sort({ createdAt: -1 })
    .lean();

  res.json({
    success: true,
    data: nominations,
  });
});

const submitNomination = asyncHandler(async (req, res) => {
  const { electionId, constituencyId, statement } = req.body;

  const candidate = await Candidate.findOne({ userId: req.user._id });
  if (!candidate) {
    throw new ApiError(400, 'Please create your candidate profile before submitting a nomination.');
  }

  const election = await Election.findById(electionId);
  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }

  const now = new Date();
  if (now > new Date(election.nominationEndDate) && election.status !== 'draft') {
    throw new ApiError(400, 'The nomination deadline for this election has passed.');
  }

  const targetConstituencyId = constituencyId || candidate.constituencyId;
  const isAllowedConstituency = election.constituencyIds.some(
    (cid) => cid.toString() === targetConstituencyId.toString()
  );
  if (!isAllowedConstituency) {
    throw new ApiError(400, 'Your constituency is not included in this election.');
  }

  const existing = await Nomination.findOne({
    candidateId: candidate._id,
    electionId: election._id,
  });
  if (existing) {
    throw new ApiError(409, 'You have already submitted a nomination for this election.');
  }

  const nomination = await Nomination.create({
    candidateId: candidate._id,
    electionId: election._id,
    constituencyId: targetConstituencyId,
    partyId: candidate.partyId,
    status: 'submitted',
    statement,
    submittedAt: new Date(),
  });

  const populated = await Nomination.findById(nomination._id)
    .populate('electionId', 'title electionType status')
    .populate('constituencyId', 'name code state')
    .populate('partyId', 'name shortName colorHex');

  await recordAuditLog({
    req,
    actor: req.user,
    action: 'NOMINATION_SUBMITTED',
    resourceType: 'Nomination',
    resourceId: nomination._id,
    details: { electionId: election._id.toString() },
  });

  res.status(201).json({
    success: true,
    message: 'Nomination submitted for Election Commission review.',
    data: populated,
  });
});

const withdrawNomination = asyncHandler(async (req, res) => {
  const candidate = await Candidate.findOne({ userId: req.user._id });
  if (!candidate) {
    throw new ApiError(404, 'Candidate profile not found.');
  }

  const nomination = await Nomination.findOne({
    _id: req.params.id,
    candidateId: candidate._id,
  }).populate('electionId');

  if (!nomination) {
    throw new ApiError(404, 'Nomination not found.');
  }

  if (nomination.electionId?.status === 'active' || nomination.electionId?.status === 'ended') {
    throw new ApiError(400, 'Cannot withdraw nomination once voting has started.');
  }

  nomination.status = 'withdrawn';
  await nomination.save();

  res.json({
    success: true,
    message: 'Nomination withdrawn.',
    data: nomination,
  });
});

module.exports = {
  submitNominationSchema,
  listNominations,
  submitNomination,
  withdrawNomination,
};
