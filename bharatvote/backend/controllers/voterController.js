const { z } = require('zod');
const VoterProfile = require('../models/VoterProfile');
const Constituency = require('../models/Constituency');
const Election = require('../models/Election');
const Candidate = require('../models/Candidate');
const VotingParticipation = require('../models/VotingParticipation');
const ElectionResult = require('../models/ElectionResult');
const Notification = require('../models/Notification');
const User = require('../models/User');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { recordAuditLog } = require('../services/auditService');

const upsertVoterProfileSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  phone: z.string().trim().optional(),
  dateOfBirth: z.string().min(4, 'Date of birth is required'),
  gender: z.enum(['Male', 'Female', 'Other', 'Prefer not to say']).default('Prefer not to say'),
  address: z.string().trim().min(4, 'Address is required').max(300),
  constituencyId: z.string().min(1, 'Constituency is required'),
});

function generateDemoVoterId() {
  const randomDigits = Math.floor(100000 + Math.random() * 900000);
  return `BV-DEMO-${randomDigits}`;
}

const getMyProfile = asyncHandler(async (req, res) => {
  const profile = await VoterProfile.findOne({ userId: req.user._id })
    .populate('constituencyId')
    .lean();

  const participations = await VotingParticipation.find({ voterId: req.user._id })
    .select('electionId constituencyId receiptCode participatedAt')
    .lean();

  res.json({
    success: true,
    data: {
      user: req.user,
      voterProfile: profile,
      participationsCount: participations.length,
    },
  });
});

const upsertMyProfile = asyncHandler(async (req, res) => {
  const data = req.body;
  const constituency = await Constituency.findById(data.constituencyId);
  if (!constituency) {
    throw new ApiError(404, 'Selected constituency does not exist.');
  }

  if (data.fullName || data.phone !== undefined) {
    await User.findByIdAndUpdate(req.user._id, {
      ...(data.fullName ? { fullName: data.fullName } : {}),
      ...(data.phone !== undefined ? { phone: data.phone } : {}),
    });
  }

  let profile = await VoterProfile.findOne({ userId: req.user._id });
  if (!profile) {
    profile = await VoterProfile.create({
      userId: req.user._id,
      voterIdNumber: generateDemoVoterId(),
      dateOfBirth: new Date(data.dateOfBirth),
      gender: data.gender,
      address: data.address,
      state: constituency.state,
      district: constituency.district,
      constituencyId: constituency._id,
      verificationStatus: 'verified',
      verifiedAt: new Date(),
    });
  } else {
    profile.dateOfBirth = new Date(data.dateOfBirth);
    profile.gender = data.gender;
    profile.address = data.address;
    profile.state = constituency.state;
    profile.district = constituency.district;
    profile.constituencyId = constituency._id;
    await profile.save();
  }

  const populated = await VoterProfile.findById(profile._id).populate('constituencyId');
  const updatedUser = await User.findById(req.user._id).select('-passwordHash');

  await recordAuditLog({
    req,
    actor: req.user,
    action: 'VOTER_PROFILE_UPDATED',
    resourceType: 'VoterProfile',
    resourceId: profile._id,
    details: { constituencyId: constituency._id.toString() },
  });

  res.json({
    success: true,
    message: 'Voter profile saved successfully.',
    data: {
      user: updatedUser,
      voterProfile: populated,
    },
  });
});

/**
 * Returns voter's participation history (elections voted in + opaque receipt codes + published winners).
 * Never reveals which candidate the voter chose.
 */
const getVotingHistory = asyncHandler(async (req, res) => {
  const participations = await VotingParticipation.find({ voterId: req.user._id })
    .populate('electionId', 'title electionType status votingStartDate votingEndDate resultsPublishedAt')
    .populate('constituencyId', 'name code state district')
    .sort({ participatedAt: -1 })
    .lean();

  const publishedElectionIds = participations
    .filter((p) => p.electionId?.status === 'results_published')
    .map((p) => p.electionId._id);

  const publishedResults = await ElectionResult.find({
    electionId: { $in: publishedElectionIds },
    isPublished: true,
  })
    .populate('winningCandidateId', 'fullName')
    .lean();

  const resultMap = new Map(
    publishedResults.map((r) => [`${r.electionId.toString()}:${r.constituencyId.toString()}`, r])
  );

  const history = participations.map((p) => {
    const key = `${p.electionId?._id?.toString()}:${p.constituencyId?._id?.toString()}`;
    const result = resultMap.get(key);
    return {
      _id: p._id,
      receiptCode: p.receiptCode,
      participatedAt: p.participatedAt,
      election: p.electionId,
      constituency: p.constituencyId,
      publishedSummary: result
        ? {
            turnoutPercentage: result.turnoutPercentage,
            totalVotesCast: result.totalVotesCast,
            winnerName: result.winningCandidateId?.fullName || null,
          }
        : null,
    };
  });

  res.json({
    success: true,
    data: history,
  });
});

/**
 * Aggregated payload for the Mobile Voter Dashboard.
 */
const getVoterDashboard = asyncHandler(async (req, res) => {
  const voterProfile = await VoterProfile.findOne({ userId: req.user._id })
    .populate('constituencyId')
    .lean();

  const constituencyId = voterProfile?.constituencyId?._id;

  const electionFilter = constituencyId ? { constituencyIds: constituencyId } : {};

  const [activeElections, upcomingElections, publishedElections, participations, featuredCandidates, announcements] =
    await Promise.all([
      Election.find({ ...electionFilter, status: 'active' })
        .populate('constituencyIds', 'name code state')
        .sort({ votingEndDate: 1 })
        .lean(),
      Election.find({ ...electionFilter, status: 'upcoming' })
        .populate('constituencyIds', 'name code state')
        .sort({ votingStartDate: 1 })
        .limit(5)
        .lean(),
      Election.find({ ...electionFilter, status: 'results_published' })
        .sort({ resultsPublishedAt: -1 })
        .limit(3)
        .lean(),
      VotingParticipation.find({ voterId: req.user._id })
        .select('electionId receiptCode participatedAt')
        .lean(),
      Candidate.find({
        verificationStatus: 'verified',
        ...(constituencyId ? { constituencyId } : { isFeatured: true }),
      })
        .populate('partyId', 'name shortName symbolName symbolIcon colorHex')
        .populate('constituencyId', 'name code state')
        .limit(6)
        .lean(),
      Notification.find({
        $or: [{ userId: req.user._id }, { userId: null, audienceRole: { $in: ['all', 'voter'] } }],
      })
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

  const participationMap = {};
  for (const p of participations) {
    participationMap[p.electionId.toString()] = {
      hasVoted: true,
      receiptCode: p.receiptCode,
      participatedAt: p.participatedAt,
    };
  }

  res.json({
    success: true,
    data: {
      demoNotice:
        'BharatVote Educational Simulation — Not an official Election Commission of India service.',
      user: req.user,
      voterProfile,
      activeElections: activeElections.map((e) => ({
        ...e,
        participation: participationMap[e._id.toString()] || { hasVoted: false },
      })),
      upcomingElections,
      publishedElections,
      totalElectionsParticipated: participations.length,
      featuredCandidates,
      announcements,
    },
  });
});

module.exports = {
  upsertVoterProfileSchema,
  getMyProfile,
  upsertMyProfile,
  getVotingHistory,
  getVoterDashboard,
};
