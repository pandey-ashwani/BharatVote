const { z } = require('zod');
const Election = require('../models/Election');
const Nomination = require('../models/Nomination');
const VotingParticipation = require('../models/VotingParticipation');
const VoterProfile = require('../models/VoterProfile');
const { ApiError, asyncHandler } = require('../middleware/errorHandler');
const { getTurnoutStats } = require('../services/votingService');

const createElectionSchema = z.object({
  title: z.string().trim().min(3),
  description: z.string().trim().min(5),
  electionType: z.enum(['lok_sabha', 'vidhan_sabha', 'municipal', 'panchayat', 'student']),
  status: z.enum(['draft', 'upcoming', 'active', 'ended', 'results_published']).optional().default('upcoming'),
  nominationStartDate: z.string(),
  nominationEndDate: z.string(),
  votingStartDate: z.string(),
  votingEndDate: z.string(),
  constituencyIds: z.array(z.string()).min(1, 'At least one constituency is required'),
  allowLiveTurnout: z.boolean().optional().default(true),
});

const listElections = asyncHandler(async (req, res) => {
  const { status, electionType, constituencyId } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (electionType) filter.electionType = electionType;
  if (constituencyId) filter.constituencyIds = constituencyId;

  const elections = await Election.find(filter)
    .populate('constituencyIds', 'name code state district type')
    .sort({ votingStartDate: -1 })
    .lean();

  let participationMap = new Map();
  if (req.user?.role === 'voter') {
    const parts = await VotingParticipation.find({ voterId: req.user._id })
      .select('electionId receiptCode participatedAt')
      .lean();
    participationMap = new Map(parts.map((p) => [p.electionId.toString(), p]));
  }

  const enriched = elections.map((e) => {
    const p = participationMap.get(e._id.toString());
    return {
      ...e,
      participation: p
        ? { hasVoted: true, receiptCode: p.receiptCode, participatedAt: p.participatedAt }
        : { hasVoted: false },
    };
  });

  res.json({
    success: true,
    data: enriched,
  });
});

const getElectionById = asyncHandler(async (req, res) => {
  const election = await Election.findById(req.params.id)
    .populate('constituencyIds', 'name code state district type')
    .lean();

  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }

  let voterConstituencyId = req.query.constituencyId || null;
  let participation = { hasVoted: false };

  if (req.user?.role === 'voter') {
    const [profile, part] = await Promise.all([
      VoterProfile.findOne({ userId: req.user._id }).lean(),
      VotingParticipation.findOne({ voterId: req.user._id, electionId: election._id })
        .select('receiptCode participatedAt constituencyId')
        .lean(),
    ]);
    if (!voterConstituencyId && profile) {
      voterConstituencyId = profile.constituencyId.toString();
    }
    if (part) {
      participation = {
        hasVoted: true,
        receiptCode: part.receiptCode,
        participatedAt: part.participatedAt,
      };
    }
  }

  const nomFilter = { electionId: election._id, status: 'approved' };
  if (voterConstituencyId) {
    nomFilter.constituencyId = voterConstituencyId;
  }

  const approvedNominations = await Nomination.find(nomFilter)
    .populate({
      path: 'candidateId',
      populate: [
        { path: 'partyId', select: 'name shortName symbolName symbolIcon colorHex' },
        { path: 'constituencyId', select: 'name code state district' },
      ],
    })
    .lean();

  const candidates = approvedNominations
    .filter((n) => n.candidateId)
    .map((n) => n.candidateId);

  const turnout = election.allowLiveTurnout ? await getTurnoutStats(election._id) : null;

  res.json({
    success: true,
    data: {
      election,
      participation,
      candidates,
      turnout,
    },
  });
});

const getElectionPublicStatistics = asyncHandler(async (req, res) => {
  const election = await Election.findById(req.params.id)
    .populate('constituencyIds', 'name code state')
    .lean();

  if (!election) {
    throw new ApiError(404, 'Election not found.');
  }

  const [overallTurnout, approvedCandidatesCount] = await Promise.all([
    getTurnoutStats(election._id),
    Nomination.countDocuments({ electionId: election._id, status: 'approved' }),
  ]);

  res.json({
    success: true,
    data: {
      electionId: election._id,
      title: election.title,
      status: election.status,
      approvedCandidatesCount,
      turnout: overallTurnout,
      note: 'Public turnout statistics only. Individual votes and live candidate counts are never exposed.',
    },
  });
});

module.exports = {
  createElectionSchema,
  listElections,
  getElectionById,
  getElectionPublicStatistics,
};
